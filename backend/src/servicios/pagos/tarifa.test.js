import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pagoChoferDe } from './tarifa.js';

test('el porcentaje de la cotización se aplica antes del redondeo a $50', () => {
    assert.equal(pagoChoferDe(15000, '79.50'), 11950);
    assert.equal(pagoChoferDe(15000, '80'), 12000);
    assert.equal(pagoChoferDe(15000, null), 11700);
    assert.equal(pagoChoferDe(12000), 9350);
});
