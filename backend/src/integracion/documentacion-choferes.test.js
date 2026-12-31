import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomInt } from 'node:crypto';
import { rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { levantarApi, SALTEAR } from './entorno.js';
import { cargarDocumentacion, documentosDePrueba } from './documentacionPrueba.js';
import { hoyArgentina, sumarDias } from '../servicios/documentacionChofer.js';

describe('documentación de los choferes (integración)', { skip: SALTEAR }, () => {
    let e;
    let admin;
    let soporte;
    let avisarDocumentosPorVencer;
    const codigos = [];

    before(async () => {
        e = await levantarApi();
        ({ avisarDocumentosPorVencer } = await import('../servicios/vencimientosDocumentos.js'));
        admin = await e.conRol('doc.admin', 'admin');
        soporte = await e.conRol('doc.sop', 'soporte');
    });
    after(async () => {
        for (const c of codigos) {
            await rm(fileURLToPath(new URL(`../../uploads/choferes/${c}`, import.meta.url)), { recursive: true, force: true });
        }
        await e?.cerrar();
    });

    const dniNuevo = () => String(randomInt(20_000_000, 89_999_999));

    async function choferNuevo(sufijo, vehiculoId = 'utilitario') {
        const s = await e.cuenta(sufijo);
        const dni = dniNuevo();
        const r = await e.http('post', '/api/choferes/postulacion', { token: s.token }).send({
            nombreCompleto: 'Ana Gomez', email: 'ana.gomez@correo.com', telefono: '11 5555-0101',
            domicilio: 'Av. Corrientes 1000, CABA', dni, vehiculoId, escaneoFacialOk: true, livenessOk: true,
            dniEscaneado: `00123456789@GOMEZ@ANA@F@${dni}@A@01/01/1990@01/01/2020`,
        });
        assert.equal(r.status, 201, JSON.stringify(r.body));
        const codigo = r.body.usuario.chofer.codigo;
        codigos.push(codigo);
        return { ...s, token: r.body.token, codigo, vehiculoId };
    }

    const subir = (c, tipo, cuerpo) => e.http('put', `/api/choferes/yo/documentacion/${tipo}`, { token: c.token }).send(cuerpo);
    const ofertas = (c) => e.http('get', '/api/asignaciones/disponibles', { token: c.token });

    test('un chofer nuevo sin documentación no recibe ofertas hasta completarla', async () => {
        const c = await choferNuevo('doc.nuevo');
        const sin = await ofertas(c);
        assert.equal(sin.status, 200);
        assert.equal(sin.body.documentacionBloqueada, true);
        assert.match(sin.body.aviso, /Completá tu documentación/);
        assert.deepEqual(sin.body.ofertas, []);

        const cli = await e.cuenta('doc.nuevo.cli');
        const envio = await e.crearEnvio(cli);
        const tomar = await e.http('post', `/api/asignaciones/${envio.codigo}/tomar`, { token: c.token });
        assert.equal(tomar.status, 409);
        assert.match(tomar.body.error, /documentación/);

        const antes = await e.http('get', '/api/choferes/yo/documentacion', { token: c.token });
        assert.equal(antes.body.estado.faltantes.length, 6);

        await cargarDocumentacion(e, c.token, c.vehiculoId);
        const despues = await e.http('get', '/api/choferes/yo/documentacion', { token: c.token });
        assert.equal(despues.body.estado.completa, true);
        assert.equal(despues.body.estado.puedeTrabajar, true);
        assert.deepEqual(despues.body.estado.pendientes.sort(), ['antecedentes', 'arca', 'cedula', 'licencia', 'seguro', 'vtv']);
        assert.deepEqual(despues.body.vehiculo, { id: 'utilitario', patente: 'AB123CD', marcaModelo: 'Renault Kangoo', anio: 2019 });
        const vtv = despues.body.documentos.find((d) => d.tipo === 'vtv');
        assert.equal(vtv.tieneFoto, true);
        assert.equal(vtv.fotoUrl, undefined, 'el chofer no recibe links a las fotos');

        const con = await ofertas(c);
        assert.equal(con.body.documentacionBloqueada, undefined);
        const tomado = await e.http('post', `/api/asignaciones/${envio.codigo}/tomar`, { token: c.token });
        assert.equal(tomado.status, 201, JSON.stringify(tomado.body));
    });

    test('valida cada documento según la normativa', async () => {
        const moto = await choferNuevo('doc.val', 'moto');
        const docs = documentosDePrueba('moto');
        const licB = await subir(moto, 'licencia', { ...docs.licencia, categoria: 'B1' });
        assert.equal(licB.status, 422);
        assert.match(licB.body.error, /clase A/);
        const vencida = await subir(moto, 'licencia', { ...docs.licencia, venceEn: sumarDias(hoyArgentina(), -1) });
        assert.equal(vencida.status, 422);
        assert.match(vencida.body.error, /vencido/);
        const sinComercial = await subir(moto, 'seguro', { ...docs.seguro, usoComercial: false });
        assert.equal(sinComercial.status, 400);
        assert.match(sinComercial.body.error, /uso comercial/);
        const patente = await subir(moto, 'cedula', { ...docs.cedula, patente: 'XYZ' });
        assert.equal(patente.status, 400);
        assert.match(patente.body.error, /patente/);
        const viejo = await subir(moto, 'antecedentes', { ...docs.antecedentes, emitidoEn: sumarDias(hoyArgentina(), -120) });
        assert.equal(viejo.status, 422);
        const cuit = await subir(moto, 'arca', { ...docs.arca, cuit: '20123456780' });
        assert.equal(cuit.status, 400);
        assert.match(cuit.body.error, /CUIT/);
        const sinFoto = await subir(moto, 'licencia', { ...docs.licencia, fotoBase64: undefined });
        assert.equal(sinFoto.status, 400);

        // La VTV se exime solo a un vehículo nuevo: primero hace falta la cédula con el año.
        const sinCedula = await subir(moto, 'vtv', { exenta: true });
        assert.equal(sinCedula.status, 422);
        assert.equal((await subir(moto, 'cedula', docs.cedula)).status, 200);
        const exenta = await subir(moto, 'vtv', { exenta: true });
        assert.equal(exenta.status, 422, 'un vehículo 2019 ya tiene que hacer la VTV');
        assert.match(exenta.body.error, /ya tiene que tener/);
        const nuevo = await subir(moto, 'cedula', { ...docs.cedula, anio: Number(hoyArgentina().slice(0, 4)) - 1 });
        assert.equal(nuevo.status, 200);
        assert.equal((await subir(moto, 'vtv', { exenta: true })).status, 200);

        assert.equal((await subir(moto, 'pasaporte', {})).status, 404);
        const cliente = await e.cuenta('doc.val.cli');
        assert.equal((await e.http('put', '/api/choferes/yo/documentacion/licencia', { token: cliente.token }).send(docs.licencia)).status, 403);
    });

    test('el admin revisa la documentación: rechazar bloquea y avisa; volver a cargarla destraba', async () => {
        const c = await choferNuevo('doc.rev');
        await cargarDocumentacion(e, c.token, c.vehiculoId);
        // La bandeja muestra los 100 más viejos: se dan por revisados los de otros choferes de prueba.
        await e.pool.query(
            `UPDATE documentos_chofer SET estado = 'aprobado'
             WHERE estado = 'pendiente' AND chofer_id <> (SELECT id FROM choferes WHERE codigo = $1)`,
            [c.codigo]
        );

        const bandeja = await e.http('get', '/api/choferes/documentacion/pendientes', { token: admin.token });
        assert.equal(bandeja.status, 200);
        assert.ok(bandeja.body.pendientes.some((p) => p.chofer.codigo === c.codigo && p.documento.tipo === 'licencia'));
        assert.equal((await e.http('get', '/api/choferes/documentacion/pendientes', { token: soporte.token })).status, 403);

        const ficha = await e.http('get', `/api/choferes/${c.codigo}/documentacion`, { token: admin.token });
        assert.equal(ficha.status, 200);
        assert.equal(ficha.body.documentos.length, 6);
        assert.ok(ficha.body.documentos.every((d) => 'fotoUrl' in d), 'el admin recibe el link firmado de cada foto');
        assert.match(ficha.body.cuit, /^\d{11}$/);
        assert.equal((await e.http('get', `/api/choferes/${c.codigo}/documentacion`, { token: c.token })).status, 403);

        const revisar = (tipo, cuerpo) => e.http('post', `/api/choferes/${c.codigo}/documentacion/${tipo}/revision`, { token: admin.token }).send(cuerpo);
        const sinMotivo = await revisar('seguro', { aprobado: false });
        assert.equal(sinMotivo.status, 400);
        assert.match(sinMotivo.body.error, /por qué/);

        assert.equal((await revisar('seguro', { aprobado: false, motivo: 'La póliza no se lee.' })).status, 200);
        const bloqueado = await ofertas(c);
        assert.equal(bloqueado.body.documentacionBloqueada, true);
        assert.match(bloqueado.body.aviso, /rechazó un documento \(Seguro del vehículo\)/);
        const evento = await e.pool.query(
            `SELECT payload FROM outbox_events WHERE event_type = 'chofer.documento_revisado' AND aggregate_id = $1`,
            [c.codigo]
        );
        assert.equal(evento.rows[0].payload.motivo, 'La póliza no se lee.');

        assert.equal((await subir(c, 'seguro', documentosDePrueba().seguro)).status, 200);
        assert.equal((await ofertas(c)).body.documentacionBloqueada, undefined, 'el seguro nuevo queda pendiente de revisión, sin bloquear');

        assert.equal((await revisar('licencia', { aprobado: true })).status, 200);
        const yo = await e.http('get', '/api/choferes/yo/documentacion', { token: c.token });
        assert.equal(yo.body.documentos.find((d) => d.tipo === 'licencia').estado, 'aprobado');
        assert.equal((await e.http('post', `/api/choferes/CH-NOEXIS/documentacion/licencia/revision`, { token: admin.token }).send({ aprobado: true })).status, 404);
    });

    test('un documento vencido bloquea las ofertas y el trabajo diario avisa una sola vez', async () => {
        const c = await choferNuevo('doc.venc');
        await cargarDocumentacion(e, c.token, c.vehiculoId);
        const hoy = hoyArgentina();

        await e.pool.query(
            `UPDATE documentos_chofer d SET vence_en = $2 FROM choferes c
             WHERE c.id = d.chofer_id AND c.codigo = $1 AND d.tipo = 'licencia'`,
            [c.codigo, sumarDias(hoy, 5)]
        );
        assert.ok((await avisarDocumentosPorVencer(e.pool, hoy)) >= 1);
        const porVencer = await e.pool.query(
            `SELECT id, payload FROM outbox_events WHERE event_type = 'chofer.documento_por_vencer' AND aggregate_id = $1`,
            [c.codigo]
        );
        assert.equal(porVencer.rows.length, 1);
        assert.equal(porVencer.rows[0].payload.vencido, false);
        assert.equal(porVencer.rows[0].payload.etapa, '7');
        await avisarDocumentosPorVencer(e.pool, hoy);
        const repetido = await e.pool.query(
            `SELECT count(*)::int AS n FROM outbox_events WHERE event_type = 'chofer.documento_por_vencer' AND aggregate_id = $1`,
            [c.codigo]
        );
        assert.equal(repetido.rows[0].n, 1, 'el aviso de 7 días sale una sola vez');

        // Una nueva carga puede conservar el vencimiento y tener otra versión.
        await e.pool.query(
            `UPDATE documentos_chofer d SET actualizado_en = d.actualizado_en + interval '1 second', aviso_7_en = NULL
             FROM choferes c WHERE c.id = d.chofer_id AND c.codigo = $1 AND d.tipo = 'licencia'`,
            [c.codigo]
        );
        const { despachar } = await import('../outbox/index.js');
        const anterior = porVencer.rows[0].id;
        assert.equal((await despachar({ ids: [anterior] })).procesado, 1);
        const descartado = await e.pool.query('SELECT id FROM notificaciones WHERE evento_id = $1', [anterior]);
        assert.equal(descartado.rowCount, 0);

        await e.pool.query(
            `UPDATE documentos_chofer d SET vence_en = $2 FROM choferes c
             WHERE c.id = d.chofer_id AND c.codigo = $1 AND d.tipo = 'licencia'`,
            [c.codigo, sumarDias(hoy, -1)]
        );
        const r = await ofertas(c);
        assert.equal(r.body.documentacionBloqueada, true);
        assert.match(r.body.aviso, /vencida \(Licencia de conducir\)/);
        await avisarDocumentosPorVencer(e.pool, hoy);
        const vencido = await e.pool.query(
            `SELECT id, payload FROM outbox_events WHERE event_type = 'chofer.documento_por_vencer' AND aggregate_id = $1 ORDER BY id DESC LIMIT 1`,
            [c.codigo]
        );
        assert.equal(vencido.rows[0].payload.vencido, true);
        const ids = [vencido.rows[0].id];
        await despachar({ ids });
        const avisos = await e.pool.query('SELECT titulo FROM notificaciones WHERE evento_id = ANY($1)', [ids]);
        assert.deepEqual(avisos.rows, [{ titulo: 'Tenés un documento vencido' }]);
    });

    test('los choferes anteriores a este requisito siguen trabajando mientras completan la documentación', async () => {
        const c = await choferNuevo('doc.legado');
        await e.pool.query('UPDATE choferes SET documentacion_obligatoria = FALSE WHERE codigo = $1', [c.codigo]);
        const r = await ofertas(c);
        assert.equal(r.body.documentacionBloqueada, undefined);
        const yo = await e.http('get', '/api/choferes/yo/documentacion', { token: c.token });
        assert.equal(yo.body.estado.puedeTrabajar, true);
        assert.equal(yo.body.estado.faltantes.length, 6);
    });
});
