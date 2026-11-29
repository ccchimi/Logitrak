import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { levantarApi, SALTEAR } from './entorno.js';
import { levantarStorageFalso, leerZip } from './storageFalso.js';
import { nombreDelArchivo, zipDeExportacion } from '../servicios/exportacionCuenta.js';

describe('nombreDelArchivo', () => {
    test('usa el usuario y la fecha, sin caracteres raros', () => {
        assert.equal(
            nombreDelArchivo('ana/../x', new Date('2026-11-19T15:00:00Z')),
            'logitrak-datos-ana_.._x-2026-11-19.json'
        );
        assert.equal(nombreDelArchivo('ana', new Date('2026-11-19T15:00:00Z'), 'zip'), 'logitrak-datos-ana-2026-11-19.zip');
    });
});

describe('zipDeExportacion (pendiente #12)', () => {
    const datos = { formato: 'logitrak.exportacion', version: 2 };
    const archivos = [
        { ruta: 'a/uno.jpg', nombre: 'archivos/entregas/ENV-1.jpg' },
        { ruta: 'a/dos.jpg', nombre: 'archivos/chats/ENV-1.jpg' },
        { ruta: 'a/tres.jpg', nombre: 'archivos/chats/ENV-1-2.jpg' },
    ];
    const contenidos = { 'a/uno.jpg': Buffer.alloc(600, 1), 'a/tres.jpg': Buffer.alloc(600, 3) };
    const descargar = async (ruta) => contenidos[ruta] ?? null;

    test('incluye lo que baja de Storage y lista lo que falta o no entra, con el motivo', async () => {
        const { zip, datos: final } = await zipDeExportacion({ datos, archivos }, { descargar, maxBytes: 1000 });
        const leido = leerZip(zip);

        assert.deepEqual(Object.keys(leido), ['datos.json', 'archivos/entregas/ENV-1.jpg']);
        assert.deepEqual(leido['archivos/entregas/ENV-1.jpg'], contenidos['a/uno.jpg']);
        assert.equal(final.archivos.incluidos, 1);
        const [falta, tope] = final.archivos.noIncluidos;
        assert.equal(falta.archivo, 'archivos/chats/ENV-1.jpg');
        assert.match(falta.motivo, /recuperar/);
        assert.equal(tope.archivo, 'archivos/chats/ENV-1-2.jpg');
        assert.match(tope.motivo, /tamaño/);
        assert.deepEqual(JSON.parse(leido['datos.json'].toString('utf8')), final);
        assert.match(final.aclaracion, /carpeta archivos\//);
    });

    test('si Storage falla, la copia sale igual, sin ese archivo', async () => {
        const { datos: final } = await zipDeExportacion(
            { datos, archivos: archivos.slice(0, 1) },
            { descargar: async () => { throw new Error('caído'); } }
        );
        assert.equal(final.archivos.incluidos, 0);
        assert.equal(final.archivos.noIncluidos.length, 1);
    });
});

describe('exportar los datos de la cuenta (integración)', { skip: SALTEAR }, () => {
    let entorno;
    let api;
    let cuenta;
    let crearEnvio;
    let pool;
    let clave;
    let storage;

    before(async () => {
        // Storage falso antes de levantar la API: el cliente se crea una sola vez.
        storage = await levantarStorageFalso();
        entorno = await levantarApi();
        ({ api, cuenta, crearEnvio, pool, clave } = entorno);
    });

    after(async () => {
        await entorno?.cerrar();
        await storage?.cerrar();
    });

    const exportar = (s, contrasena = clave) =>
        api('/api/perfil/exportar', { metodo: 'POST', token: s.token, cuerpo: { contrasena } });

    test('pide sesión y contraseña', async () => {
        const s = await cuenta('exp.clave');

        assert.equal((await api('/api/perfil/exportar', { metodo: 'POST', cuerpo: { contrasena: clave } })).status, 401);
        assert.equal((await api('/api/perfil/exportar', { metodo: 'POST', token: s.token, cuerpo: {} })).status, 400);
        const mal = await exportar(s, 'otra-cosa');
        assert.equal(mal.status, 401);
        assert.match(mal.body.error, /contraseña/);
    });

    test('un cliente recibe sus envíos, pagos, cupones, soporte y sesiones, sin secretos', async () => {
        const s = await cuenta('exp.cliente');
        const id = s.perfil.id;
        const envio = await crearEnvio(s);
        await pool.query(
            `INSERT INTO cupones (cliente_id, envio_id, descuento_pct, motivo) VALUES ($1, (SELECT id FROM envios WHERE codigo = $2), 10, 'Demora en el retiro')`,
            [id, envio.codigo]
        );
        const ticket = (await pool.query(
            `INSERT INTO soporte_tickets (usuario_id, asunto, categoria) VALUES ($1, 'Consulta', 'envio') RETURNING id`,
            [id]
        )).rows[0];
        await pool.query(
            `INSERT INTO soporte_mensajes (ticket_id, autor, autor_id, autor_nombre, texto) VALUES ($1, 'usuario', $2, 'Cuenta de Prueba', '¿Cuándo llega?')`,
            [ticket.id, id]
        );

        const r = await exportar(s);
        assert.equal(r.status, 200, JSON.stringify(r.body));
        assert.match(r.body.archivo, new RegExp(`^logitrak-datos-${s.usuario.replace('.', '\\.')}-\\d{4}-\\d{2}-\\d{2}\\.json$`));

        const d = r.body.datos;
        assert.equal(d.formato, 'logitrak.exportacion');
        assert.equal(d.cuenta.usuario, s.usuario);
        assert.equal(d.cuenta.rol, 'cliente');
        assert.equal(d.chofer, null);
        assert.equal(d.cotizaciones.length, 1);
        assert.equal(d.envios[0].codigo, envio.codigo);
        assert.ok(d.envios[0].historial.length > 0, 'trae el historial del envío');
        assert.equal(d.pagos[0].envio, envio.codigo);
        assert.equal(d.pagos[0].estado, 'aprobado');
        assert.deepEqual(d.pagos[0].tarjeta, { marca: d.pagos[0].tarjeta.marca, ultimos4: '3704' });
        assert.equal(d.cupones[0].envioDeOrigen, envio.codigo);
        assert.ok(d.cupones[0].venceEn);
        assert.equal(d.soporte[0].mensajes[0].autor, 'vos');
        assert.equal(d.soporte[0].mensajes[0].texto, '¿Cuándo llega?');
        assert.ok(d.sesiones.length >= 1);
        assert.ok(d.ingresos.some((i) => i.exito));

        const texto = JSON.stringify(d);
        const hash = (await pool.query('SELECT contrasena_hash FROM usuarios WHERE id = $1', [id])).rows[0].contrasena_hash;
        assert.ok(!texto.includes(hash), 'no incluye el hash de la contraseña');
        assert.ok(!texto.includes(s.refreshToken), 'no incluye el refresh token');
        const tokenHash = (await pool.query('SELECT token_hash FROM sesiones WHERE usuario_id = $1 LIMIT 1', [id])).rows[0].token_hash;
        assert.ok(!texto.includes(tokenHash), 'no incluye el hash de las sesiones');
        assert.ok(!/pin/i.test(Object.keys(d.envios[0]).join(',')), 'no incluye el PIN de entrega');
    });

    test('no mezcla datos de otra cuenta', async () => {
        const ajena = await cuenta('exp.ajena');
        await crearEnvio(ajena);
        const s = await cuenta('exp.propia');

        const d = (await exportar(s)).body.datos;
        assert.deepEqual([d.envios.length, d.pagos.length, d.cotizaciones.length], [0, 0, 0]);
        assert.ok(d.ingresos.every((i) => i.exito !== undefined));
    });

    test('un chofer recibe sus datos de verificación y sus calificaciones, sin las rutas de las fotos', async () => {
        const s = await cuenta('exp.chofer');
        const id = s.perfil.id;
        await pool.query(`UPDATE usuarios SET rol = 'chofer' WHERE id = $1`, [id]);
        await pool.query(
            `INSERT INTO choferes (codigo, usuario_id, nombre_completo, email, telefono, domicilio, dni, selfie_path, dni_frente_path, vehiculo_id)
             VALUES ($1, $2, 'Ana Pérez', 'ana@mail.com', '1155551234', 'Av. Siempre Viva 742', $3, 'uploads/secreto/selfie.jpg', NULL, 'moto')`,
            [`CH-X${id}`, id, String(31000000 + id)]
        );
        const cliente = await cuenta('exp.dueno');
        const envio = await crearEnvio(cliente);
        await pool.query(
            `UPDATE envios SET estado = 'entregado', chofer_id = (SELECT id FROM choferes WHERE usuario_id = $1) WHERE codigo = $2`,
            [id, envio.codigo]
        );
        await pool.query(
            `INSERT INTO valoraciones (envio_id, chofer_id, cliente_id, puntaje, comentario)
             SELECT e.id, e.chofer_id, e.cliente_id, 5, 'Muy amable' FROM envios e WHERE e.codigo = $1`,
            [envio.codigo]
        );

        const d = (await exportar(s)).body.datos;
        assert.equal(d.chofer.dni, String(31000000 + id));
        assert.equal(d.chofer.vehiculo.id, 'moto');
        assert.equal(d.chofer.verificacion.tieneSelfieGuardada, true);
        assert.equal(d.chofer.verificacion.tieneFotoDelDniGuardada, false);
        assert.deepEqual(d.chofer.calificacionesRecibidas.map((v) => [v.envio, v.puntaje, v.comentario]), [[envio.codigo, 5, 'Muy amable']]);
        assert.ok(!JSON.stringify(d).includes('uploads/secreto'), 'no expone dónde se guardan las fotos');

        const delCliente = (await exportar(cliente)).body.datos;
        assert.equal(delCliente.calificacionesHechas[0].comentario, 'Muy amable');
    });

    test('con conArchivos: un .zip con datos.json, las fotos y los adjuntos, sin las rutas internas', async () => {
        const s = await cuenta('exp.zip');
        const id = s.perfil.id;
        const envio = await crearEnvio(s);
        const envioId = (await pool.query('SELECT id FROM envios WHERE codigo = $1', [envio.codigo])).rows[0].id;
        const foto = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 9, 9, 9]);
        const recibo = Buffer.from('%PDF-1.4 recibo');

        await pool.query('UPDATE envios SET foto_entrega_path = $1 WHERE id = $2', ['interno-x7/entrega.jpg', envioId]);
        storage.guardar('interno-x7/entrega.jpg', foto);
        await pool.query(
            `INSERT INTO envio_mensajes (envio_id, autor_id, autor_rol, texto, foto_ruta, foto_tipo)
             VALUES ($1, $2, 'cliente', NULL, 'interno-x7/chat-1.jpg', 'image/jpeg'),
                    ($1, $2, 'cliente', NULL, 'interno-x7/chat-borrada.jpg', 'image/jpeg')`,
            [envioId, id]
        );
        storage.guardar('interno-x7/chat-1.jpg', foto);
        const ticket = (await pool.query(
            `INSERT INTO soporte_tickets (usuario_id, asunto, categoria) VALUES ($1, 'Factura', 'pago') RETURNING id, codigo`,
            [id]
        )).rows[0];
        await pool.query(
            `INSERT INTO soporte_mensajes (ticket_id, autor, autor_id, autor_nombre, texto, adjunto_ruta, adjunto_nombre, adjunto_tipo, adjunto_bytes)
             VALUES ($1, 'usuario', $2, 'Cuenta de Prueba', 'Adjunto el recibo', 'interno-x7/recibo.pdf', 'recibo de pago.pdf', 'application/pdf', $3)`,
            [ticket.id, id, recibo.length]
        );
        storage.guardar('interno-x7/recibo.pdf', recibo, 'application/pdf');

        const r = await api('/api/perfil/exportar', { metodo: 'POST', token: s.token, cuerpo: { contrasena: clave, conArchivos: true } });
        assert.equal(r.status, 200, JSON.stringify(r.body));
        assert.match(r.body.archivo, /\.zip$/);

        const zip = leerZip(Buffer.from(r.body.zipBase64, 'base64'));
        const entrega = `archivos/entregas/${envio.codigo}.jpg`;
        const adjunto = `archivos/soporte/${ticket.codigo}-recibo_de_pago.pdf`;
        assert.deepEqual(Object.keys(zip).sort(), ['datos.json', `archivos/chats/${envio.codigo}.jpg`, entrega, adjunto].sort());
        assert.deepEqual(zip[entrega], foto);
        assert.deepEqual(zip[adjunto], recibo);

        const d = JSON.parse(zip['datos.json'].toString('utf8'));
        assert.equal(d.version, 2);
        assert.equal(d.envios[0].fotoDeEntrega, entrega);
        assert.equal(d.soporte[0].mensajes[0].adjunto.archivo, adjunto);
        assert.deepEqual(d.chatsDeEnvios.map((m) => m.foto), [`archivos/chats/${envio.codigo}.jpg`, `archivos/chats/${envio.codigo}-2.jpg`]);
        assert.equal(d.archivos.incluidos, 3);
        assert.deepEqual(d.archivos.noIncluidos.map((n) => n.archivo), [`archivos/chats/${envio.codigo}-2.jpg`]);
        assert.ok(!zip['datos.json'].toString('utf8').includes('interno-x7'), 'no expone las rutas de Storage');
        assert.deepEqual(r.body.datos, d);

        const soloJson = await api('/api/perfil/exportar', { metodo: 'POST', token: s.token, cuerpo: { contrasena: clave } });
        assert.equal(soloJson.body.zipBase64, undefined, 'sin conArchivos sigue siendo el .json de siempre');
        assert.equal(soloJson.body.datos.envios[0].fotoDeEntrega, entrega);
    });

    test('con conArchivos, el chofer recibe su selfie y la foto del DNI', async () => {
        const s = await cuenta('exp.zipch');
        const id = s.perfil.id;
        await pool.query(`UPDATE usuarios SET rol = 'chofer' WHERE id = $1`, [id]);
        await pool.query(
            `INSERT INTO choferes (codigo, usuario_id, nombre_completo, email, telefono, domicilio, dni, selfie_path, dni_frente_path, vehiculo_id)
             VALUES ($1, $2, 'Ana Pérez', 'ana@mail.com', '1155551234', 'Av. Siempre Viva 742', $3, 'interno-c/selfie.jpg', 'interno-c/dni.png', 'moto')`,
            [`CH-Z${id}`, id, String(32000000 + id)]
        );
        storage.guardar('interno-c/selfie.jpg', Buffer.from('selfie'));
        storage.guardar('interno-c/dni.png', Buffer.from('dni'), 'image/png');

        const r = await api('/api/perfil/exportar', { metodo: 'POST', token: s.token, cuerpo: { contrasena: clave, conArchivos: true } });
        const zip = leerZip(Buffer.from(r.body.zipBase64, 'base64'));

        assert.equal(zip['archivos/verificacion/selfie.jpg'].toString(), 'selfie');
        assert.equal(zip['archivos/verificacion/dni-frente.png'].toString(), 'dni');
        assert.equal(r.body.datos.chofer.verificacion.selfie, 'archivos/verificacion/selfie.jpg');
        assert.equal(r.body.datos.chofer.verificacion.fotoDelDni, 'archivos/verificacion/dni-frente.png');
    });

    test('una cuenta eliminada ya no puede exportar', async () => {
        const s = await cuenta('exp.borrada');
        assert.equal((await api('/api/perfil/eliminar-cuenta', { metodo: 'POST', token: s.token, cuerpo: { contrasena: clave } })).status, 200);

        assert.ok([401, 404].includes((await exportar(s)).status));
    });
});
