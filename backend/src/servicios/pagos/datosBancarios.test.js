import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cbuValido, cuitValido, esCvu, ultimos } from './datosBancarios.js';

// Números inventados que cumplen los dígitos verificadores.
test('CBU/CVU: 22 dígitos con los dos verificadores', () => {
    assert.equal(cbuValido('0170099240000012345672'), true);
    assert.equal(cbuValido('0170099 2 4000001234567 2'), true, 'acepta espacios');
    assert.equal(cbuValido('0170099240000012345673'), false, 'segundo verificador mal');
    assert.equal(cbuValido('0170099340000012345672'), false, 'primer verificador mal');
    assert.equal(cbuValido('017009924000001234567'), false, 'faltan dígitos');
    assert.equal(cbuValido(''), false);
    assert.equal(esCvu('0000003100012345678901'), true);
    assert.equal(esCvu('0170099240000012345672'), false);
});

test('CUIT/CUIL: 11 dígitos con verificador módulo 11', () => {
    assert.equal(cuitValido('20-12345678-6'), true);
    assert.equal(cuitValido('20123456781'), false);
    assert.equal(cuitValido('2012345678'), false);
});

test('la cuenta se muestra abreviada', () => {
    assert.equal(ultimos('0170099240000012345672'), '…5672');
});
