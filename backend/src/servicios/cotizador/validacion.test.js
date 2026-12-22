import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cotizarConDistanciaPorCalle, cotizarEnServidor, revalidarCargaGuardada } from './index.js';
import { guardarCotizacion } from '../../esquemas/envios.js';

const base = {
    codigo: 'COT-PRUEBA', origen: 'Cabildo 2000, Belgrano', destino: 'Rivadavia 5000, Caballito',
    descripcionCarga: 'una caja de ropa', pesoKg: 4, bultos: 1,
};

for (const cambio of [
    { descripcionCarga: 'un peruano' }, { descripcionCarga: 'una ballena' }, { descripcionCarga: 'una persona y ropa de bebé' },
    { descripcionCarga: 'un perro y comida para perro' }, { descripcionCarga: 'una caja' }, { descripcionCarga: 'un regalo' },
    { descripcionCarga: 'una valena' }, { descripcionCarga: 'una pistola' }, { descripcionCarga: 'un medicamento' },
    { descripcionCarga: 'un solvente inflamable' }, { descripcionCarga: 'una heladera' }, { descripcionCarga: undefined },
    { descripcionCarga: 'ropa' + ' '.repeat(300) + 'y un gato' }, { descripcionCarga: 'una notebook', pesoKg: 500 },
    { bultos: -1 }, { bultos: 0 }, { bultos: 1.5 }, { bultos: 201 }, { altoCm: 0 }, { pesoKg: 12001 },
    { largoCm: 501, anchoCm: 501, altoCm: 501 }, { anchoCm: 601 }, { destino: 'Palermo, CABA' },
]) {
    test('rechaza sin pedir distancia ' + JSON.stringify(cambio), async () => {
        let llamadas = 0;
        const r = await cotizarConDistanciaPorCalle(
            { ...base, ...cambio, permitido: true, confirmado: true, categoriaCarga: 'general', vehiculoId: 'camion' },
            new Date(), { consultarDistancia: async () => { llamadas++; } }
        );
        assert.equal(r.exito, false);
        assert.equal(llamadas, 0);
        assert.ok(r.problemas[0].codigo);
    });
}

test('el contrato opcional mantiene números como texto y descarta la clasificación del cliente', () => {
    const limpia = guardarCotizacion.parse({ ...base, bultos: undefined, pesoKg: '4', categoriaCarga: 'peligroso', permitido: true });
    assert.equal(limpia.pesoKg, 4);
    assert.equal(limpia.permitido, undefined);
    assert.equal(cotizarEnServidor(limpia).cotizacion.carga.categoria, 'indumentaria');
    assert.equal(guardarCotizacion.safeParse({ ...base, descripcionCarga: 17 }).success, false);
});

test('no autoriza sin vehículo y protocolo de frío compatibles', () => {
    const c = cotizarEnServidor({ ...base, descripcionCarga: 'comida refrigerada' }).cotizacion;
    const fila = {
        origen: base.origen, destino: base.destino, peso_kg: '4.00', peso_facturable_kg: '4.00', bultos: 1,
        descripcion_carga: c.carga.descripcion, categoria_carga: c.carga.categoria, vehiculo_id: c.vehiculo.id,
        detalle: c, distancia_km: c.distanciaKm, emitida_en: c.emitidaEn,
    };
    assert.equal(c.vehiculo.id, 'utilitario');
    assert.equal(revalidarCargaGuardada(fila).exito, true);
    for (const cambio of [
        { vehiculo_id: 'moto' }, { categoria_carga: 'general' }, { detalle: {} }, { descripcion_carga: 'una persona' },
        { descripcion_carga: 'Carga sin descripción' }, { peso_facturable_kg: '1.00' }, { largo_cm: 750 },
    ]) assert.equal(revalidarCargaGuardada({ ...fila, ...cambio }).exito, false);
});
