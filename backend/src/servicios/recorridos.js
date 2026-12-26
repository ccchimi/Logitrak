import { log } from '../observabilidad/logger.js';

// Routes API de Google (computeRoutes), que reemplazó a la Directions API: la
// vieja quedó como "legacy" y los proyectos nuevos ya no la pueden habilitar.
// La clave sigue en GOOGLE_DIRECTIONS_KEY y tiene que tener habilitada la Routes API.
const URL_ROUTES = 'https://routes.googleapis.com/directions/v2:computeRoutes';
const CAMPOS = 'routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline';
const TTL_MS = 30 * 60 * 1000;
const MAX_CACHE = 500;
const ESPERA_MS = 8000;

export class ErrorRecorrido extends Error {
    constructor(status, mensaje) {
        super(mensaje);
        this.status = status;
    }
}

export function decodificarPolilinea(texto) {
    const puntos = [];
    let i = 0;
    let lat = 0;
    let lng = 0;
    const siguiente = () => {
        let resultado = 0;
        let desplazamiento = 0;
        let b;
        do {
            b = texto.charCodeAt(i++) - 63;
            resultado |= (b & 0x1f) << desplazamiento;
            desplazamiento += 5;
        } while (b >= 0x20 && i < texto.length);
        return resultado & 1 ? ~(resultado >> 1) : resultado >> 1;
    };
    while (i < texto.length) {
        lat += siguiente();
        lng += siguiente();
        puntos.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
    }
    return puntos;
}

// "1260s" -> 1260
const segundos = (duracion) => Math.round(Number.parseFloat(String(duracion ?? '0').replace(/s$/, '')) || 0);

/**
 * Pide la ruta en auto a la Routes API. Devuelve { ruta } con la primera ruta,
 * { sinRuta: true } si Google no encontró ninguna, o { error } si rechazó el
 * pedido (clave inválida, API sin habilitar, cuota). Si Google no responde a
 * tiempo, lanza el error de la red.
 */
async function consultarRoutes(origen, destino, { clave, fetchImpl, esperaMs }) {
    const r = await fetchImpl(URL_ROUTES, {
        method: 'POST',
        signal: AbortSignal.timeout(esperaMs),
        headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': clave.trim(),
            'X-Goog-FieldMask': CAMPOS,
        },
        body: JSON.stringify({
            origin: origen,
            destination: destino,
            travelMode: 'DRIVE',
            routingPreference: 'TRAFFIC_UNAWARE',
            polylineQuality: 'HIGH_QUALITY',
            languageCode: 'es-419',
            regionCode: 'ar',
        }),
    });
    const datos = await r.json().catch(() => ({}));
    if (r.ok === false || datos.error) {
        const err = datos.error ?? {};
        // Una dirección que Google no reconoce llega como 400 INVALID_ARGUMENT o NOT_FOUND.
        if (err.status === 'NOT_FOUND') return { sinRuta: true };
        return { error: { estado: err.status ?? r.status, detalle: err.message } };
    }
    const ruta = datos.routes?.[0];
    return ruta ? { ruta } : { sinRuta: true };
}

const porCoordenadas = (p) => ({ location: { latLng: { latitude: p.lat, longitude: p.lng } } });

const cache = new Map();
const redondear = (n) => n.toFixed(5);
const claveCache = (o, d) => [o.lat, o.lng, d.lat, d.lng].map(redondear).join(',');

export function limpiarCacheRecorridos() {
    cache.clear();
}

export async function obtenerRecorrido(origen, destino, { clave = process.env.GOOGLE_DIRECTIONS_KEY, fetchImpl = fetch, ahora = Date.now() } = {}) {
    if (!clave?.trim()) {
        throw new ErrorRecorrido(503, 'El trazado de rutas no está configurado en el servidor.');
    }

    const k = claveCache(origen, destino);
    const guardado = cache.get(k);
    if (guardado && guardado.vence > ahora) return guardado.recorrido;

    let respuesta;
    try {
        respuesta = await consultarRoutes(porCoordenadas(origen), porCoordenadas(destino), { clave, fetchImpl, esperaMs: ESPERA_MS });
    } catch (e) {
        log().warn({ err: e }, 'Routes: Google no respondió');
        throw new ErrorRecorrido(502, 'No se pudo calcular la ruta. Probá de nuevo en un rato.');
    }

    if (respuesta.sinRuta) {
        throw new ErrorRecorrido(404, 'No hay una ruta por calles entre esos puntos.');
    }
    if (respuesta.error) {
        log().error({ googleStatus: respuesta.error.estado, detalle: respuesta.error.detalle }, 'Routes rechazó el pedido (clave, API sin habilitar o cuota)');
        throw new ErrorRecorrido(502, 'No se pudo calcular la ruta. Probá de nuevo en un rato.');
    }

    const { ruta } = respuesta;
    const recorrido = {
        coordenadas: decodificarPolilinea(ruta.polyline?.encodedPolyline ?? ''),
        distanciaMetros: ruta.distanceMeters ?? 0,
        duracionSegundos: segundos(ruta.duration),
    };

    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
    cache.set(k, { recorrido, vence: ahora + TTL_MS });
    return recorrido;
}

// Distancia por calle para la cotización (pendiente #27). A diferencia del
// recorrido del mapa, acá no hay coordenadas: se le pasan a Google las
// direcciones normalizadas por el cotizador. Nunca lanza: si no hay clave,
// Google no responde a tiempo o no encuentra la ruta, devuelve null y la
// cotización sigue con la distancia estimada.
const ESPERA_COTIZACION_MS = 3000;
const cacheDistancias = new Map();

export function limpiarCacheDistancias() {
    cacheDistancias.clear();
}

export async function obtenerDistanciaPorCalle(origen, destino, { clave = process.env.GOOGLE_DIRECTIONS_KEY, fetchImpl = fetch, ahora = Date.now() } = {}) {
    if (!clave?.trim() || !origen?.trim() || !destino?.trim()) return null;

    const direccion = (texto) => `${texto.trim()}, Argentina`;
    const k = `${origen.trim().toLowerCase()}|${destino.trim().toLowerCase()}`;
    const guardado = cacheDistancias.get(k);
    if (guardado && guardado.vence > ahora) return guardado.distancia;

    let respuesta;
    try {
        respuesta = await consultarRoutes(
            { address: direccion(origen) },
            { address: direccion(destino) },
            { clave, fetchImpl, esperaMs: ESPERA_COTIZACION_MS }
        );
    } catch (e) {
        log().warn({ err: e }, 'Routes no respondió a tiempo: la cotización usa la distancia estimada');
        return null;
    }

    if (respuesta.error) {
        log().error({ googleStatus: respuesta.error.estado, detalle: respuesta.error.detalle }, 'Routes rechazó la consulta de distancia (clave, API sin habilitar o cuota)');
        return null;
    }
    const metros = respuesta.ruta?.distanceMeters ?? 0;
    if (!(metros > 0)) return null;
    const distancia = {
        km: metros / 1000,
        duracionMin: Math.round(segundos(respuesta.ruta.duration) / 60),
    };

    if (cacheDistancias.size >= MAX_CACHE) cacheDistancias.delete(cacheDistancias.keys().next().value);
    cacheDistancias.set(k, { distancia, vence: ahora + TTL_MS });
    return distancia;
}
