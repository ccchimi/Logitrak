import test from 'node:test';
import assert from 'node:assert/strict';
import { MANEJADORES } from './manejadores.js';

async function cuerpo(tipo, datos, envio) {
    const cliente = { query: async () => ({ rows: envio ? [envio] : [], rowCount: 1 }) };
    const ctx = { push: [] };
    const payload = { clienteId: 5, envioCodigo: 'E1', monto: 1250.25, ...datos };
    await MANEJADORES[tipo](cliente, { id: 1, event_type: tipo, payload }, ctx);
    assert.equal(ctx.push.length, 1);
    return ctx.push[0].cuerpo;
}

test('la devolución por duplicado tiene prioridad y muestra el importe en la moneda original', async () => {
    const tipo = 'pago.devuelto';
    assert.match(await cuerpo(tipo, { duplicadoDe: 1, manual: true }), /segundo pago \(\$1\.250,25\)/);
    assert.match(await cuerpo(tipo, { manual: true, moneda: 'USD' }), /pago de USD 1\.250,25 del envío E1/);
    assert.match(await cuerpo(tipo), /ya estaba cancelado/);
});

test('la cancelación solo anuncia un reintegro si se concretó', async () => {
    const tipo = 'envio.cancelado_por_cliente';
    assert.equal(await cuerpo(tipo), 'Cancelaste el envío E1.');
    assert.match(await cuerpo(tipo, { estabaPago: true }), /en revisión/);
    assert.match(await cuerpo(tipo, { estabaPago: true, reembolsado: true }), /Te devolvimos el pago/);
});

test('la asignación admite datos incompletos del chofer', async () => {
    const mensaje = envio => cuerpo('envio.asignado', {}, envio);
    assert.equal(await mensaje(), 'Un chofer tomó tu envío E1 y va camino al retiro.');
    assert.equal(await mensaje({ chofer_nombre: 'Ana' }), 'Ana tomó tu envío E1 y va camino al retiro.');
    assert.match(await mensaje({ chofer_nombre: 'Ana', vehiculo_nombre: 'Moto' }), /Ana tomó tu envío E1 \(Moto\)/);
});

test('los avisos de respaldo distinguen el acceso de la renovación sin mostrar códigos', async () => {
    for (const [accion, titulo] of [
        ['acceso_respaldo', 'Se usó un código de respaldo para ingresar'],
        ['codigos_renovados', 'Se renovaron tus códigos de respaldo'],
    ]) {
        const ctx = { push: [] };
        const evento = { event_type: 'usuario.doble_factor', id: 8, payload: { usuarioId: 5, accion, codigo: 'dato-privado' } };
        await MANEJADORES[evento.event_type]({ query: async () => ({ rowCount: 1 }) }, evento, ctx);
        assert.equal(ctx.push.length, 1);
        assert.equal(ctx.push[0].usuarioId, 5);
        assert.equal(ctx.push[0].titulo, titulo);
        assert.doesNotMatch(JSON.stringify(ctx.push), /dato-privado/);
    }
});

test('la revisión de un documento sin vencimiento sigue avisando tanto aprobación como rechazo', async () => {
    const tipo = 'chofer.documento_revisado';
    const datos = { tipoDocumento: 'cedula', usuarioId: 5 };
    assert.match(await cuerpo(tipo, { ...datos, aprobado: true }), /aprobó/);
    assert.match(await cuerpo(tipo, { ...datos, aprobado: false, motivo: 'Ilegible' }), /Ilegible/);
});
