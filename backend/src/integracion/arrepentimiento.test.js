import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { levantarApi, SALTEAR } from './entorno.js';

describe('/api/arrepentimientos (integración)', { skip: SALTEAR }, () => {
    let e;
    let soporte;

    before(async () => {
        e = await levantarApi();
        soporte = await e.conRol('arr.equipo', 'soporte');
    });
    after(() => e?.cerrar());

    const pedir = (cuerpo) => e.api('/api/arrepentimientos', { metodo: 'POST', cuerpo });
    const listar = (s) => e.api('/api/arrepentimientos', { token: s?.token });

    test('sin iniciar sesión: devuelve un código en el momento', async () => {
        const r = await pedir({ nombre: 'Laura Méndez', contacto: 'laura@mail.com', detalle: 'Me arrepentí' });
        assert.equal(r.status, 201, JSON.stringify(r.body));
        assert.match(r.body.codigo, /^ARR-\d{4}-\d{6}$/);
        assert.match(r.body.mensaje, new RegExp(r.body.codigo));

        const fila = (await e.pool.query('SELECT * FROM arrepentimientos WHERE codigo = $1', [r.body.codigo])).rows[0];
        assert.equal(fila.nombre, 'Laura Méndez');
        assert.equal(fila.envio_id, null);
        assert.equal(fila.ticket_id, null, 'sin envío no hay a qué cuenta asociar la consulta');
    });

    test('con el código de un envío: abre una consulta escalada para su cliente', async () => {
        const cliente = await e.cuenta('arr.cliente');
        const envio = await e.crearEnvio(cliente);
        const r = await pedir({ nombre: 'Cuenta de Prueba', contacto: '11 5555-0000', codigoEnvio: envio.codigo.toLowerCase() });
        assert.equal(r.status, 201, JSON.stringify(r.body));

        const fila = (await e.pool.query(
            `SELECT a.codigo_envio, t.usuario_id, t.envio_id, t.estado, t.asunto, m.texto
             FROM arrepentimientos a
             JOIN soporte_tickets t ON t.id = a.ticket_id
             JOIN soporte_mensajes m ON m.ticket_id = t.id
             WHERE a.codigo = $1`,
            [r.body.codigo]
        )).rows[0];
        assert.equal(fila.codigo_envio, envio.codigo, 'el código se guarda en mayúsculas');
        assert.equal(fila.usuario_id, cliente.perfil.id);
        assert.equal(fila.estado, 'escalado');
        assert.equal(fila.asunto, 'Botón de arrepentimiento');
        assert.match(fila.texto, new RegExp(r.body.codigo));
    });

    test('un código de envío que no existe se guarda igual, sin consulta', async () => {
        const r = await pedir({ nombre: 'Otra Persona', contacto: 'otra@mail.com', codigoEnvio: 'TRK-2026-999999' });
        assert.equal(r.status, 201);
        const fila = (await e.pool.query('SELECT envio_id, ticket_id FROM arrepentimientos WHERE codigo = $1', [r.body.codigo])).rows[0];
        assert.deepEqual(fila, { envio_id: null, ticket_id: null });
    });

    test('datos incompletos o con formato inválido: 400', async () => {
        assert.equal((await pedir({})).status, 400);
        assert.equal((await pedir({ nombre: 'Ana', contacto: 'x' })).status, 400);
        assert.equal((await pedir({ nombre: 'Ana Pérez', contacto: 'ana@mail.com', codigoEnvio: 'cualquier cosa' })).status, 400);
    });

    test('el equipo los lista y los marca atendidos; un cliente no', async () => {
        const r = await pedir({ nombre: 'Para Atender', contacto: 'atender@mail.com' });
        const cliente = await e.cuenta('arr.curioso');
        assert.equal((await listar(cliente)).status, 403);
        assert.equal((await listar()).status, 401);

        const lista = await listar(soporte);
        assert.equal(lista.status, 200);
        const pedido = lista.body.pedidos.find((p) => p.codigo === r.body.codigo);
        assert.ok(pedido, 'aparece entre los pendientes');
        assert.equal(pedido.atendidoEn, null);

        const atender = (s) => e.api(`/api/arrepentimientos/${r.body.codigo}/atendido`, { metodo: 'POST', token: s.token });
        assert.equal((await atender(cliente)).status, 403);
        assert.equal((await atender(soporte)).status, 200);
        assert.equal((await atender(soporte)).status, 404, 'no se atiende dos veces');

        const despues = (await listar(soporte)).body.pedidos.find((p) => p.codigo === r.body.codigo);
        assert.ok(despues.atendidoEn);
    });
});
