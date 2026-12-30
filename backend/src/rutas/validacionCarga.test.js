import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../db/pool.js';
import { rutasAlta } from './envios/alta.js';
import { rutasCotizaciones } from './cotizaciones.js';
import { cotizarEnServidor } from '../servicios/cotizador/index.js';

const base = { origen: 'Cabildo 2000, Belgrano', destino: 'Rivadavia 5000, Caballito', pesoKg: 2, bultos: 1 };
const carga = cotizarEnServidor({ ...base, descripcionCarga: 'ropa' }).cotizacion;
const fila = {
    id: 5, cliente_id: 7, estado: 'emitida', emitida_en: carga.emitidaEn, detalle: carga,
    origen: base.origen, destino: base.destino, peso_kg: 2, peso_facturable_kg: 2, bultos: 1,
    descripcion_carga: 'ropa', categoria_carga: carga.carga.categoria, vehiculo_id: carga.vehiculo.id,
};

async function ejecutar(router, body) {
    const post = router.stack.find(capa => capa.route?.methods.post).route.stack.at(-1).handle;
    const salida = {
        status(codigo) { this.codigo = codigo; return this; },
        json(datos) { this.datos = datos; },
    };
    await post({ usuario: { id: 7 }, body }, salida);
    return salida;
}

test('POST cotizaciones no persiste una descripción prohibida ni incompleta', async t => {
    const consulta = t.mock.method(pool, 'query', async () => ({ rows: [] }));
    for (const descripcionCarga of ['una ballena', 'una caja', 'un peruano', 'una persona y ropa de bebé', '']) {
        const r = await ejecutar(rutasCotizaciones, { ...base, codigo: 'COT-1', descripcionCarga, confirmado: true });
        assert.equal(r.codigo, 422);
        assert.ok(r.datos.problemas.length);
    }
    assert.equal(consulta.mock.callCount(), 0);
});

function simular(t, datos, previo = [], unidades = [{ id: carga.vehiculo.id }]) {
    const sql = [];
    const conexion = {
        async query(sentencia) {
            sql.push(sentencia.trim().split(/\s/)[0]);
            if (sentencia.includes('FROM vehiculos')) return { rows: unidades };
            if (sentencia.includes('FOR UPDATE')) return { rows: [datos] };
            if (sentencia.includes('INSERT INTO envios')) return { rows: [{ id: 9, codigo: 'ENV-9' }] };
            return { rows: previo };
        },
        release() { sql.push('release'); },
    };
    t.mock.method(pool, 'connect', async () => conexion);
    return sql;
}

for (const cambio of [{ descripcion_carga: 'un pez' }, { descripcion_carga: null }, { peso_kg: 13000 }, { vehiculo_id: 'camion' }]) {
    test('POST envíos revierte antes de escribir ' + JSON.stringify(cambio), async t => {
        const sql = simular(t, { ...fila, ...cambio });
        const r = await ejecutar(rutasAlta, { cotizacionId: 5, descripcionCarga: 'ropa', confirmado: true });
        assert.equal(r.codigo, 422);
        assert.deepEqual(sql, ['BEGIN', 'SELECT', 'ROLLBACK', 'release']);
    });
}

test('una repetición devuelve el pedido existente incluso si la política cambió', async t => {
    const sql = simular(t, { ...fila, estado: 'confirmada', descripcion_carga: null }, [{ id: 1, codigo: 'ENV-1' }]);
    const r = await ejecutar(rutasAlta, { cotizacionId: 5 });
    assert.equal(r.codigo, 200);
    assert.equal(r.datos.reutilizado, true);
    assert.deepEqual(sql, ['BEGIN', 'SELECT', 'SELECT', 'ROLLBACK', 'release']);
});

test('la cotización válida se confirma una sola vez y conserva la transacción', async t => {
    const sql = simular(t, fila);
    const r = await ejecutar(rutasAlta, { cotizacionId: 5 });
    assert.equal(r.codigo, 201);
    assert.deepEqual(sql, ['BEGIN', 'SELECT', 'SELECT', 'UPDATE', 'INSERT', 'INSERT', 'COMMIT', 'release']);
});

test('una unidad retirada del catálogo bloquea el alta antes de confirmar', async t => {
    const sql = simular(t, fila, [], []);
    const r = await ejecutar(rutasAlta, { cotizacionId: 5 });
    assert.equal(r.codigo, 422);
    assert.equal(r.datos.problemas[0].codigo, 'vehiculo_incompatible');
    assert.deepEqual(sql, ['BEGIN', 'SELECT', 'SELECT', 'ROLLBACK', 'release']);
});

test('una carga refrigerada solo se guarda con la capacidad verificada en la flota', async t => {
    const consulta = t.mock.method(pool, 'query', async () => ({ rows: [] }));
    t.mock.method(globalThis, 'fetch', async () => { throw new Error('Sin red'); });
    const r = await ejecutar(rutasCotizaciones, { ...base, codigo: 'COT-1', descripcionCarga: 'helado congelado' });
    assert.equal(r.codigo, 422);
    assert.equal(consulta.mock.callCount(), 2);
    assert.match(consulta.mock.calls[0].arguments[0], /FROM tarifarios/);
    assert.deepEqual(consulta.mock.calls[1].arguments[1], ['utilitario', 2, 1, 0, 'cadena_frio']);
});
