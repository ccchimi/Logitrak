import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levantarApi, SALTEAR } from './entorno.js';

test('cambio de correo: conserva el anterior hasta confirmar y sincroniza al chofer', { skip: SALTEAR }, async t => {
    const e = await levantarApi();
    t.after(() => e.cerrar());
    const s = await e.conRol('mailcho', 'chofer');
    const id = s.perfil.id;
    const anterior = 'anterior' + id + '@example.org';
    const nuevo = 'nuevo' + id + '@example.org';
    await e.pool.query('UPDATE usuarios SET email = $2 WHERE id = $1', [id, anterior]);
    await e.pool.query('UPDATE usuarios SET correo_verificado_en = now() WHERE id = $1', [id]);
    await e.pool.query(
        `INSERT INTO choferes (codigo, usuario_id, nombre_completo, email, telefono, domicilio, dni)
         VALUES ($1, $2, 'Chofer Prueba', $3, '1155550000', 'Calle 1', $4)`,
        ['CH-M' + id, id, anterior, String(80000000 + id)]
    );
    const direcciones = async () => (await e.pool.query(
        `SELECT u.email, c.email AS ficha, u.correo_verificado_en IS NOT NULL AS verificado
         FROM usuarios u JOIN choferes c ON c.usuario_id = u.id WHERE u.id = $1`, [id]
    )).rows[0];
    const solicitar = () => e.http('put', '/api/perfil/datos', s).send({ contrasenaActual: e.clave, email: nuevo });
    process.env.RESEND_API_KEY = 'simulada';
    process.env.CORREO_REMITENTE = 'soporte@example.org';
    process.env.URL_WEB_ACCESO = 'https://example.org/app/';
    let token;
    let entrega = false;
    t.mock.method(globalThis, 'fetch', async (_url, opciones) => {
        const mensaje = JSON.parse(opciones.body);
        assert.deepEqual(mensaje.to, [nuevo]);
        token = mensaje.text.match(/#cambiar=([0-9a-f]{64})/)[1];
        return { ok: entrega };
    });
    assert.equal((await solicitar()).status, 502);
    entrega = true;
    assert.equal((await solicitar()).status, 202);
    assert.equal((await solicitar()).status, 429);
    const confirmar = contrasenaActual => e.http('post', '/api/correo/confirmar')
        .send({ tipo: 'cambiar', token, contrasenaActual });
    assert.equal((await confirmar('incorrecta')).status, 400);
    assert.deepEqual(await direcciones(), { email: anterior, ficha: anterior, verificado: true });
    const resultados = await Promise.all([confirmar(e.clave), confirmar(e.clave)]);
    assert.deepEqual(resultados.map(r => r.status).sort(), [200, 400]);
    assert.deepEqual(await direcciones(), { email: nuevo, ficha: nuevo, verificado: true });
});
