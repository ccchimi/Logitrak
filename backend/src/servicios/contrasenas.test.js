import { test } from 'node:test';
import assert from 'node:assert/strict';
import bcryptjs from 'bcryptjs';
import { compare, hash } from './contrasenas.js';

test('hash y compare en hilos dan lo mismo que bcryptjs', async () => {
    const h = await hash('una-clave-larga', 4);
    assert.match(h, /^\$2[aby]\$04\$/);
    assert.equal(await compare('una-clave-larga', h), true);
    assert.equal(await compare('otra', h), false);
    assert.equal(bcryptjs.compareSync('una-clave-larga', h), true, 'compatible con los hashes guardados');
    assert.equal(await compare('una-clave-larga', bcryptjs.hashSync('una-clave-larga', 4)), true);
});

test('muchos pedidos a la vez terminan por orden de llegada', async () => {
    const h = bcryptjs.hashSync('x', 8);
    const orden = [];
    await Promise.all(Array.from({ length: 12 }, (_, i) => compare('x', h).then(() => orden.push(i))));
    assert.equal(orden.length, 12);
    // Con varios hilos el orden exacto puede variar un poco, pero el primero
    // no puede quedar entre los últimos (con bcryptjs async todos terminaban
    // juntos al final).
    assert.ok(orden.indexOf(0) < 6, `orden: ${orden}`);
});
