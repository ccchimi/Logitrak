import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { atraparErroresAsincronos } from './erroresAsincronos.js';

test('un error en una ruta async llega al manejador de errores y el servidor sigue respondiendo', async () => {
    atraparErroresAsincronos();
    const app = express();
    app.get('/falla', async () => {
        await Promise.resolve();
        throw new Error('la base no responde');
    });
    app.get('/sincronica', () => {
        throw new Error('error común');
    });
    app.get('/bien', async (_req, res) => res.json({ ok: true }));
    const errores = [];
    // Express reconoce el manejador de errores por sus cuatro parámetros.
    // eslint-disable-next-line no-unused-vars
    app.use((err, _req, res, _next) => {
        errores.push(err.message);
        res.status(500).json({ exito: false });
    });

    assert.equal((await request(app).get('/falla')).status, 500);
    assert.equal((await request(app).get('/sincronica')).status, 500);
    assert.equal((await request(app).get('/bien')).status, 200);
    assert.deepEqual(errores, ['la base no responde', 'error común']);
});
