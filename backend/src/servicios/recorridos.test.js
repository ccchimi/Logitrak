import { beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
    decodificarPolilinea,
    ErrorRecorrido,
    limpiarCacheDistancias,
    limpiarCacheRecorridos,
    obtenerDistanciaPorCalle,
    obtenerRecorrido,
} from './recorridos.js';
import { consultaRecorrido } from '../esquemas/recorridos.js';

const ORIGEN = { lat: -34.5627, lng: -58.4565 };
const DESTINO = { lat: -34.6186, lng: -58.4373 };

// Simula la Routes API: guarda cada pedido (URL, encabezados y cuerpo) y
// responde con el cuerpo y el código HTTP indicados.
function googleResponde(cuerpo, { status = 200 } = {}) {
    const llamadas = [];
    const fetchImpl = async (url, opciones = {}) => {
        llamadas.push({ url: String(url), headers: opciones.headers ?? {}, cuerpo: JSON.parse(opciones.body ?? '{}'), metodo: opciones.method });
        return { ok: status < 400, status, json: async () => cuerpo };
    };
    return { fetchImpl, llamadas };
}

const RUTA_OK = {
    routes: [{
        distanceMeters: 8200,
        duration: '1260s',
        polyline: { encodedPolyline: '_p~iF~ps|U_ulLnnqC_mqNvxq`@' },
    }],
};
const DENEGADA = { error: { code: 403, status: 'PERMISSION_DENIED', message: 'Routes API has not been used in project' } };

describe('decodificarPolilinea', () => {
    test('decodifica el ejemplo de la documentación de Google', () => {
        assert.deepEqual(decodificarPolilinea('_p~iF~ps|U_ulLnnqC_mqNvxq`@'), [
            { latitude: 38.5, longitude: -120.2 },
            { latitude: 40.7, longitude: -120.95 },
            { latitude: 43.252, longitude: -126.453 },
        ]);
        assert.deepEqual(decodificarPolilinea(''), []);
    });
});

describe('obtenerRecorrido', () => {
    beforeEach(() => limpiarCacheRecorridos());

    test('pide la ruta en auto a la Routes API y devuelve la polilínea, la distancia y la duración', async () => {
        const { fetchImpl, llamadas } = googleResponde(RUTA_OK);
        const r = await obtenerRecorrido(ORIGEN, DESTINO, { clave: ' clave-servidor ', fetchImpl });

        assert.equal(r.coordenadas.length, 3);
        assert.deepEqual(r.coordenadas[1], { latitude: 40.7, longitude: -120.95 });
        assert.equal(r.distanciaMetros, 8200);
        assert.equal(r.duracionSegundos, 1260);

        const [pedido] = llamadas;
        assert.equal(pedido.url, 'https://routes.googleapis.com/directions/v2:computeRoutes');
        assert.equal(pedido.metodo, 'POST');
        assert.equal(pedido.headers['X-Goog-Api-Key'], 'clave-servidor', 'la clave viaja en un encabezado, no en la URL');
        assert.match(pedido.headers['X-Goog-FieldMask'], /routes\.polyline\.encodedPolyline/);
        assert.deepEqual(pedido.cuerpo.origin, { location: { latLng: { latitude: -34.5627, longitude: -58.4565 } } });
        assert.equal(pedido.cuerpo.travelMode, 'DRIVE');
        assert.equal(pedido.cuerpo.regionCode, 'ar');
    });

    test('la segunda consulta igual sale de la caché, hasta que vence', async () => {
        const { fetchImpl, llamadas } = googleResponde(RUTA_OK);
        const ahora = Date.now();
        await obtenerRecorrido(ORIGEN, DESTINO, { clave: 'k', fetchImpl, ahora });
        await obtenerRecorrido({ lat: -34.562701, lng: -58.456501 }, DESTINO, { clave: 'k', fetchImpl, ahora: ahora + 1000 });
        assert.equal(llamadas.length, 1);

        await obtenerRecorrido(ORIGEN, DESTINO, { clave: 'k', fetchImpl, ahora: ahora + 31 * 60 * 1000 });
        assert.equal(llamadas.length, 2);
    });

    test('sin clave configurada responde 503 sin llamar a Google', async () => {
        const { fetchImpl, llamadas } = googleResponde(RUTA_OK);
        await assert.rejects(obtenerRecorrido(ORIGEN, DESTINO, { clave: '', fetchImpl }), (e) => e instanceof ErrorRecorrido && e.status === 503);
        assert.equal(llamadas.length, 0);
    });

    test('sin ruta posible es 404; clave rechazada o caída de Google es 502 y no se cachea', async () => {
        await assert.rejects(
            obtenerRecorrido(ORIGEN, DESTINO, { clave: 'k', fetchImpl: googleResponde({}).fetchImpl }),
            (e) => e.status === 404,
            'sin ruta, la Routes API responde un objeto vacío'
        );
        const denegada = googleResponde(DENEGADA, { status: 403 });
        await assert.rejects(obtenerRecorrido(ORIGEN, DESTINO, { clave: 'k', fetchImpl: denegada.fetchImpl }), (e) => e.status === 502);
        await assert.rejects(obtenerRecorrido(ORIGEN, DESTINO, { clave: 'k', fetchImpl: denegada.fetchImpl }), (e) => e.status === 502);
        assert.equal(denegada.llamadas.length, 2);

        const caida = async () => { throw new Error('ECONNRESET'); };
        await assert.rejects(obtenerRecorrido(ORIGEN, DESTINO, { clave: 'k', fetchImpl: caida }), (e) => e.status === 502);
    });
});

describe('consultaRecorrido', () => {
    test('convierte los números que llegan como texto en la query', () => {
        const r = consultaRecorrido.parse({ origenLat: '-34.5', origenLng: '-58.4', destinoLat: '-34.6', destinoLng: '-58.5', extra: 'x' });
        assert.deepEqual(r, { origenLat: -34.5, origenLng: -58.4, destinoLat: -34.6, destinoLng: -58.5 });
    });

    test('rechaza coordenadas fuera de rango o ausentes', () => {
        assert.equal(consultaRecorrido.safeParse({ origenLat: '95', origenLng: '0', destinoLat: '0', destinoLng: '0' }).success, false);
        assert.equal(consultaRecorrido.safeParse({ origenLat: 'abc', origenLng: '0', destinoLat: '0', destinoLng: '0' }).success, false);
        assert.equal(consultaRecorrido.safeParse({ origenLat: '1', origenLng: '0', destinoLat: '0' }).success, false);
    });
});

describe('obtenerDistanciaPorCalle (cotización, pendiente #27)', () => {
    beforeEach(() => limpiarCacheDistancias());

    const ROSARIO = { routes: [{ distanceMeters: 300400, duration: '11700s' }] };

    test('consulta por dirección (con ", Argentina") y devuelve km y minutos', async () => {
        const { fetchImpl, llamadas } = googleResponde(ROSARIO);
        const d = await obtenerDistanciaPorCalle('Av. Corrientes 1300, CABA', 'Bv. Oroño 1200, Rosario, Santa Fe', { clave: 'k', fetchImpl });

        assert.deepEqual(d, { km: 300.4, duracionMin: 195 });
        const { cuerpo, headers } = llamadas[0];
        assert.deepEqual(cuerpo.origin, { address: 'Av. Corrientes 1300, CABA, Argentina' });
        assert.deepEqual(cuerpo.destination, { address: 'Bv. Oroño 1200, Rosario, Santa Fe, Argentina' });
        assert.equal(cuerpo.regionCode, 'ar');
        assert.equal(headers['X-Goog-Api-Key'], 'k');
    });

    test('sin clave no consulta a Google y devuelve null', async () => {
        const { fetchImpl, llamadas } = googleResponde(ROSARIO);
        assert.equal(await obtenerDistanciaPorCalle('A 1, CABA', 'B 2, CABA', { clave: '', fetchImpl }), null);
        assert.equal(llamadas.length, 0);
    });

    test('la misma consulta sale de la caché (sin distinguir mayúsculas) hasta que vence', async () => {
        const { fetchImpl, llamadas } = googleResponde(ROSARIO);
        const opciones = { clave: 'k', fetchImpl, ahora: 0 };
        await obtenerDistanciaPorCalle('A 1, CABA', 'B 2, Rosario', opciones);
        await obtenerDistanciaPorCalle('a 1, caba', 'b 2, rosario', opciones);
        assert.equal(llamadas.length, 1);
        await obtenerDistanciaPorCalle('A 1, CABA', 'B 2, Rosario', { ...opciones, ahora: 31 * 60 * 1000 });
        assert.equal(llamadas.length, 2);
    });

    test('sin ruta, con la clave rechazada o sin respuesta devuelve null en lugar de fallar', async () => {
        const casos = [
            [{}, 200],
            [DENEGADA, 403],
            [{ error: { code: 400, status: 'INVALID_ARGUMENT', message: 'origen sin geocodificar' } }, 400],
            [{ routes: [{ duration: '0s' }] }, 200],
        ];
        for (const [cuerpo, status] of casos) {
            limpiarCacheDistancias();
            const { fetchImpl } = googleResponde(cuerpo, { status });
            assert.equal(await obtenerDistanciaPorCalle('A 1, CABA', 'B 2, CABA', { clave: 'k', fetchImpl }), null);
        }
        const caido = async () => { throw new Error('timeout'); };
        assert.equal(await obtenerDistanciaPorCalle('A 1, CABA', 'B 2, CABA', { clave: 'k', fetchImpl: caido }), null);
    });
});
