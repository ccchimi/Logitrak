// Pendiente #5: lo que usa Supabase Storage, probado de punta a punta con un
// Storage falso que responde las mismas rutas HTTP (storageFalso.js). Así se
// ejercita el código real de almacenamiento.js: subir, firmar, bajar y borrar,
// y qué pasa cuando Storage no responde.
import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomInt } from 'node:crypto';
import { levantarApi, SALTEAR } from './entorno.js';
import { levantarStorageFalso } from './storageFalso.js';

const PDF = Buffer.from('%PDF-1.4\n% factura de prueba\n');
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200)]);
const pdf417 = (dni) => `00123456789@PEREZ@JUAN@M@${dni}@A@01/01/1990@01/01/2020`;

describe('Storage de punta a punta (pendiente #5, integración)', { skip: SALTEAR }, () => {
    let e;
    let storage;
    let soporte;
    let admin;

    before(async () => {
        storage = await levantarStorageFalso();
        e = await levantarApi();
        soporte = await e.conRol('sto.equipo', 'soporte');
        admin = await e.conRol('sto.admin', 'admin');
    });
    after(async () => {
        await e?.cerrar();
        await storage?.cerrar();
    });
    beforeEach(() => {
        storage.fallas.subir = false;
        storage.fallas.borrar = false;
    });

    const abrir = async (s) => (await e.http('post', '/api/soporte/tickets', { token: s.token }).send({ asunto: 'Factura' })).body.ticket;
    const escribir = (s, codigo, cuerpo) => e.http('post', `/api/soporte/tickets/${codigo}/mensajes`, { token: s.token }).send(cuerpo);
    const ver = (s, codigo) => e.http('get', `/api/soporte/tickets/${codigo}`, { token: s.token });
    const enStorage = (prefijo) => [...storage.archivos.keys()].filter((r) => r.startsWith(prefijo));

    describe('adjuntos de soporte', () => {
        test('un PDF se sube a Storage tal cual y se muestra con un link firmado; el equipo también lo ve', async () => {
            const s = await e.cuenta('sto.pdf');
            const t = await abrir(s);
            const r = await escribir(s, t.codigo, {
                texto: 'Adjunto la factura',
                adjunto: { base64: PDF.toString('base64'), tipo: 'application/pdf', nombre: 'factura de noviembre.pdf' },
            });
            assert.equal(r.status, 201, JSON.stringify(r.body));

            const [ruta] = enStorage(`soporte/${t.codigo}/`);
            assert.match(ruta, new RegExp(`^soporte/${t.codigo}/\\d+\\.pdf$`));
            assert.deepEqual(storage.archivos.get(ruta).datos, PDF, 'se guarda el archivo exacto');
            assert.equal(storage.archivos.get(ruta).tipo, 'application/pdf');

            const { adjunto } = r.body.mensaje;
            assert.deepEqual([adjunto.nombre, adjunto.tipo, adjunto.bytes], ['factura de noviembre.pdf', 'application/pdf', PDF.length]);
            assert.ok(adjunto.url.startsWith(`${storage.url}/storage/v1/object/sign/`), 'link firmado, no la ruta');

            const delEquipo = (await ver(soporte, t.codigo)).body.mensajes.find((m) => m.adjunto);
            assert.equal(delEquipo.adjunto.nombre, 'factura de noviembre.pdf');
            assert.ok(delEquipo.adjunto.url);
            const otro = await e.cuenta('sto.otro');
            assert.equal((await ver(otro, t.codigo)).status, 403, 'otra cuenta no ve el adjunto');
        });

        test('una foto con el prefijo data: se acepta y sin texto alcanza', async () => {
            const s = await e.cuenta('sto.png');
            const t = await abrir(s);
            const r = await escribir(s, t.codigo, { adjunto: { base64: `data:image/png;base64,${PNG.toString('base64')}`, tipo: 'image/png' } });
            assert.equal(r.status, 201, JSON.stringify(r.body));
            assert.equal(r.body.mensaje.adjunto.nombre, 'adjunto.png', 'sin nombre, uno por defecto');
            assert.deepEqual(storage.archivos.get(enStorage(`soporte/${t.codigo}/`)[0]).datos, PNG);
        });

        test('tipo no permitido, vacío o de más de 10 MB: se rechaza sin subir nada', async () => {
            const s = await e.cuenta('sto.mal');
            const t = await abrir(s);
            const casos = [
                [{ base64: Buffer.from('hola').toString('base64'), tipo: 'text/plain', nombre: 'nota.txt' }, 415],
                [{ base64: '', tipo: 'application/pdf' }, 400],
                [{ base64: '====', tipo: 'application/pdf' }, 400],
                [{ base64: Buffer.alloc(10 * 1024 * 1024 + 1).toString('base64'), tipo: 'application/pdf' }, 413],
            ];
            for (const [adjunto, status] of casos) {
                assert.equal((await escribir(s, t.codigo, { adjunto })).status, status, `${adjunto.tipo} → ${status}`);
            }
            assert.deepEqual(enStorage(`soporte/${t.codigo}/`), []);
            assert.equal((await ver(s, t.codigo)).body.mensajes.filter((m) => m.autor === 'usuario').length, 0);
        });

        test('si Storage no responde, avisa (502) y no guarda un mensaje sin su archivo', async () => {
            const s = await e.cuenta('sto.caido');
            const t = await abrir(s);
            storage.fallas.subir = true;
            const r = await escribir(s, t.codigo, { texto: 'Te mando el recibo', adjunto: { base64: PDF.toString('base64'), tipo: 'application/pdf' } });
            assert.equal(r.status, 502);
            assert.match(r.body.error, /No pudimos guardar el archivo/);
            assert.equal((await ver(s, t.codigo)).body.mensajes.filter((m) => m.autor === 'usuario').length, 0);
        });
    });

    describe('fotos de la postulación', () => {
        const postular = (s, dni) =>
            e.http('post', '/api/choferes/postulacion', { token: s.token }).send({
                nombreCompleto: 'Juan Perez',
                email: 'juan.perez@correo.com',
                telefono: '11 5555-0000',
                domicilio: 'Av. Cabildo 2000, CABA',
                dni,
                vehiculoId: 'utilitario',
                escaneoFacialOk: true,
                livenessOk: true,
                dniEscaneado: pdf417(dni),
                selfieBase64: `data:image/jpeg;base64,${JPG.toString('base64')}`,
                dniFrenteBase64: JPG.toString('base64'),
            });

        test('la selfie y el DNI van a Storage, y el admin los ve con links firmados', async () => {
            const s = await e.cuenta('sto.chofer');
            const r = await postular(s, String(randomInt(20_000_000, 89_999_999)));
            assert.equal(r.status, 201, JSON.stringify(r.body));
            const codigo = r.body.usuario.chofer.codigo;

            assert.deepEqual(enStorage(`choferes/${codigo}/`).sort(), [`choferes/${codigo}/dni-frente.jpg`, `choferes/${codigo}/selfie.jpg`]);
            assert.deepEqual(storage.archivos.get(`choferes/${codigo}/selfie.jpg`).datos, JPG);
            const fila = (await e.pool.query('SELECT selfie_path FROM choferes WHERE codigo = $1', [codigo])).rows[0];
            assert.equal(fila.selfie_path, `choferes/${codigo}/selfie.jpg`, 'en la base queda la ruta de Storage');

            const docs = await e.http('get', `/api/choferes/${codigo}/documentos`, { token: admin.token });
            assert.equal(docs.status, 200);
            assert.ok(docs.body.documentos.selfie.startsWith(`${storage.url}/storage/v1/object/sign/`));
            assert.ok(docs.body.documentos.dniFrente.includes('dni-frente.jpg'));
        });

        test('si Storage no responde al subir las fotos, avisa (502) y la postulación no queda a medias', async () => {
            const s = await e.cuenta('sto.chcaido');
            const dni = String(randomInt(20_000_000, 89_999_999));
            storage.fallas.subir = true;
            const r = await postular(s, dni);
            assert.equal(r.status, 502);
            assert.match(r.body.error, /No pudimos guardar las fotos/);
            assert.equal((await e.pool.query('SELECT 1 FROM choferes WHERE dni = $1', [dni])).rowCount, 0, 'no se crea la ficha');
            assert.equal((await e.pool.query('SELECT rol FROM usuarios WHERE id = $1', [s.perfil.id])).rows[0].rol, 'cliente');
        });
    });

    describe('borrado al eliminar la cuenta', () => {
        async function choferConFotos(sufijo) {
            const s = await e.cuenta(sufijo);
            const rutas = [`choferes/X-${s.perfil.id}/selfie.jpg`, `choferes/X-${s.perfil.id}/dni-frente.jpg`];
            await e.pool.query(
                `INSERT INTO choferes (codigo, usuario_id, nombre_completo, email, telefono, domicilio, dni, selfie_path, dni_frente_path)
                 VALUES ($1, $2, 'Ana Pérez', 'ana@mail.com', '1155551234', 'Av. Siempre Viva 742', $3, $4, $5)`,
                [`CH-S${s.perfil.id}`, s.perfil.id, String(randomInt(20_000_000, 89_999_999)), ...rutas]
            );
            for (const r of rutas) storage.guardar(r, JPG);
            return { s, rutas };
        }
        const eliminar = (s) => e.api('/api/perfil/eliminar-cuenta', { metodo: 'POST', token: s.token, cuerpo: { contrasena: e.clave } });

        test('las fotos se borran de Storage en el momento', async () => {
            const { s, rutas } = await choferConFotos('sto.elim');
            assert.equal((await eliminar(s)).status, 200);
            for (const r of rutas) assert.equal(storage.archivos.has(r), false, `${r} borrada`);
            assert.equal((await e.pool.query('SELECT 1 FROM archivos_por_borrar WHERE ruta = ANY($1)', [rutas])).rowCount, 0);
        });

        test('si Storage no responde, quedan anotadas y el trabajo de reintentos las borra después', async () => {
            const { s, rutas } = await choferConFotos('sto.reint');
            storage.fallas.borrar = true;
            assert.equal((await eliminar(s)).status, 200, 'la cuenta se elimina igual');
            assert.deepEqual(rutas.filter((r) => storage.archivos.has(r)), rutas, 'todavía están en Storage');
            const anotadas = (await e.pool.query('SELECT ruta, motivo FROM archivos_por_borrar WHERE ruta = ANY($1)', [rutas])).rows;
            assert.deepEqual(anotadas.map((a) => a.motivo), ['cuenta eliminada', 'cuenta eliminada']);

            storage.fallas.borrar = false;
            const { reintentarBorrados } = await import('../servicios/archivosPorBorrar.js');
            const r = await reintentarBorrados(e.pool);
            assert.ok(r.borrados >= 2);
            for (const ruta of rutas) assert.equal(storage.archivos.has(ruta), false);
            assert.equal((await e.pool.query('SELECT 1 FROM archivos_por_borrar WHERE ruta = ANY($1)', [rutas])).rowCount, 0);
        });
    });
});
