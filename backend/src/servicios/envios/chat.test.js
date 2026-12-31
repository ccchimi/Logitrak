import test from 'node:test';
import assert from 'node:assert/strict';
import { validarDestinatario } from './chat.js';

const envio = { estado: 'asignado', chofer_id: 7 };

test('el chat permite iniciar el viaje pero impide enviar a un chofer reemplazado', () => {
    assert.equal(validarDestinatario(envio, { ...envio, estado: 'en_viaje' }), null);
    assert.match(validarDestinatario(envio, { ...envio, chofer_id: 8 }), /Cambió el chofer/);
});

test('el chat vuelve a comprobar el estado al guardar', () => {
    assert.match(validarDestinatario(envio, undefined), /disponible/);
    assert.match(validarDestinatario(envio, { ...envio, estado: 'entregado' }), /terminó/);
    assert.match(validarDestinatario(envio, { ...envio, archivado_en: new Date() }), /archivado/);
});
