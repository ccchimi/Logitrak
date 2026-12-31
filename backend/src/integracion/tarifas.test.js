import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levantarApi, SALTEAR } from './entorno.js';

test('tarifas: permisos, publicación concurrente e historial de cotizaciones', { skip: SALTEAR }, async t => {
    const e = await levantarApi();
    t.after(() => e.cerrar());
    const admin = await e.conRol('taradm', 'admin');
    const cliente = await e.cuenta('tarcli');
    // Aislar las tarifas de los demás procesos que cotizan contra la misma base de CI.
    const db = await e.pool.connect();
    const original = e.pool.query.bind(e.pool);
    try {
        await db.query('CREATE TEMP TABLE tarifarios (LIKE public.tarifarios INCLUDING ALL)');
        t.mock.method(e.pool, 'query', (sql, params) => /\btarifarios\b/.test(sql)
            ? db.query(sql, params) : original(sql, params));
        const ruta = '/api/tarifas';
        const datos = { version: 0, porcentajeChofer: 80, motivo: 'Piloto inicial',
            minimos: { moto: 15000, utilitario: 35000, furgon: 55000, camion: 90000 } };
        assert.equal((await e.http('get', ruta, cliente)).status, 403);
        assert.equal((await e.http('post', ruta, cliente).send(datos)).status, 403);
        assert.equal((await e.http('post', ruta, admin).send({ ...datos, porcentajeChofer: 101 })).status, 400);
        const respuestas = await Promise.all([1, 2].map(() => e.http('post', ruta, admin).send(datos)));
        assert.deepEqual(respuestas.map(r => r.status).sort(), [201, 409]);
        const codigo = 'COT-TAR-' + Date.now();
        const cot = await e.http('post', '/api/cotizaciones', cliente).send({
            codigo, origen: 'Cabildo 2000, Belgrano', destino: 'Rivadavia 5000, Caballito',
            pesoKg: 2, bultos: 1, descripcionCarga: 'ropa',
        });
        assert.equal(cot.status, 201);
        assert.equal(cot.body.cotizacion.precio, 15000);
        const nuevo = { ...datos, version: 1, porcentajeChofer: 75, minimos: { ...datos.minimos, moto: 50000 } };
        assert.equal((await e.http('post', ruta, admin).send(nuevo)).status, 201);
        const historial = (await e.http('get', ruta, admin)).body.historial;
        assert.deepEqual(historial.map(r => r.version), [2, 1]);
        const auditoria = await db.query("SELECT codigo FROM auditoria_financiera WHERE actor_id = $1 AND accion = 'tarifario' ORDER BY id", [admin.perfil.id]);
        assert.deepEqual(auditoria.rows.map(r => r.codigo), ['1', '2']);
        const envio = await e.http('post', '/api/envios', cliente).send({ cotizacionCodigo: codigo });
        assert.equal(envio.status, 201);
        const { rows } = await db.query('SELECT precio, tarifario FROM cotizaciones WHERE codigo = $1', [codigo]);
        assert.equal(Number(rows[0].precio), 15000);
        assert.equal(rows[0].tarifario.porcentajeChofer, 80);
    } finally {
        db.release(true);
    }
});
