// Supabase Storage falso para las pruebas de integración: un servidor HTTP que
// responde las mismas rutas que usa @supabase/storage-js (ver el bucket,
// subir, bajar, firmar y borrar), con los archivos en memoria. Así se prueba
// el código real de almacenamiento.js sin salir a internet.
import http from 'node:http';
import { inflateRawSync } from 'node:zlib';

const leer = (req) =>
    new Promise((resolve, reject) => {
        const partes = [];
        req.on('data', (p) => partes.push(p));
        req.on('end', () => resolve(Buffer.concat(partes)));
        req.on('error', reject);
    });

/**
 * Levanta el servidor y apunta SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY a él.
 * Llamarlo antes de que el código pida el cliente de Storage por primera vez
 * (el cliente queda guardado en el proceso).
 */
export async function levantarStorageFalso({ bucket = 'verificacion-identidad' } = {}) {
    const archivos = new Map();
    const pedidos = [];
    // Para simular que Storage no responde: subir o borrar devuelven 500.
    const fallas = { subir: false, borrar: false };

    const objeto = `/storage/v1/object/${bucket}/`;
    const firma = `/storage/v1/object/sign/${bucket}/`;
    const noEsta = { status: 400, datos: { statusCode: '404', error: 'not_found', message: 'Object not found' } };
    const caido = { status: 500, datos: { statusCode: '500', error: 'internal', message: 'Falla simulada de Storage' } };

    // Cada ruta que usa @supabase/storage-js: devuelve { status, datos } (JSON)
    // o { archivo } (los bytes de un objeto), o null si no es esa ruta.
    const rutas = [
        ({ metodo, camino }) =>
            metodo === 'GET' && camino === `/storage/v1/bucket/${bucket}` ? { status: 200, datos: { id: bucket, name: bucket, public: false } } : null,
        ({ metodo, camino }) => {
            if (metodo !== 'POST' || !camino.startsWith(firma)) return null;
            const ruta = camino.slice(firma.length);
            return archivos.has(ruta) ? { status: 200, datos: { signedURL: `/object/sign/${bucket}/${ruta}?token=falso` } } : noEsta;
        },
        ({ metodo, camino, cuerpo, tipo }) => {
            if (metodo !== 'POST' || !camino.startsWith(objeto)) return null;
            if (fallas.subir) return caido;
            const ruta = camino.slice(objeto.length);
            archivos.set(ruta, { datos: cuerpo, tipo });
            return { status: 200, datos: { Id: ruta, Key: `${bucket}/${ruta}` } };
        },
        ({ metodo, camino }) => {
            if (metodo !== 'GET' || !camino.startsWith(objeto)) return null;
            const archivo = archivos.get(camino.slice(objeto.length));
            return archivo ? { archivo } : noEsta;
        },
        ({ metodo, camino, cuerpo }) => {
            if (metodo !== 'DELETE' || camino !== `/storage/v1/object/${bucket}`) return null;
            if (fallas.borrar) return caido;
            const { prefixes = [] } = JSON.parse(cuerpo.toString() || '{}');
            return { status: 200, datos: prefixes.filter((r) => archivos.delete(r)).map((name) => ({ name })) };
        },
    ];

    const servidor = http.createServer(async (req, res) => {
        const pedido = {
            metodo: req.method,
            camino: decodeURIComponent(req.url.split('?')[0]),
            cuerpo: await leer(req),
            tipo: req.headers['content-type'],
        };
        pedidos.push(`${pedido.metodo} ${pedido.camino}`);
        const respuesta = rutas.map((r) => r(pedido)).find(Boolean) ?? {
            status: 404,
            datos: { message: `Ruta no simulada: ${pedido.metodo} ${pedido.camino}` },
        };
        if (respuesta.archivo) {
            res.writeHead(200, { 'Content-Type': respuesta.archivo.tipo ?? 'application/octet-stream' });
            return res.end(respuesta.archivo.datos);
        }
        res.writeHead(respuesta.status, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify(respuesta.datos));
    });

    await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${servidor.address().port}`;
    process.env.SUPABASE_URL = url;
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'clave-de-servicio-falsa';
    process.env.SUPABASE_BUCKET = bucket;

    return {
        url,
        archivos,
        pedidos,
        fallas,
        guardar: (ruta, datos, tipo = 'image/jpeg') => archivos.set(ruta, { datos: Buffer.from(datos), tipo }),
        cerrar: () =>
            new Promise((r) => {
                servidor.close(r);
                // supabase-js deja conexiones abiertas (keep-alive): sin cerrarlas, el
                // proceso de pruebas no termina.
                servidor.closeAllConnections();
            }),
    };
}

/** Lee un .zip (los que arma servicios/zip.js): { nombre: Buffer }. */
export function leerZip(zip) {
    const fin = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    const cantidad = zip.readUInt16LE(fin + 10);
    let p = zip.readUInt32LE(fin + 16);
    const entradas = {};
    for (let i = 0; i < cantidad; i++) {
        const metodo = zip.readUInt16LE(p + 10);
        const comprimido = zip.readUInt32LE(p + 20);
        const largoNombre = zip.readUInt16LE(p + 28);
        const largoExtra = zip.readUInt16LE(p + 30);
        const largoComentario = zip.readUInt16LE(p + 32);
        const local = zip.readUInt32LE(p + 42);
        const nombre = zip.toString('utf8', p + 46, p + 46 + largoNombre);
        const inicio = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
        const datos = zip.subarray(inicio, inicio + comprimido);
        entradas[nombre] = metodo === 8 ? inflateRawSync(datos) : Buffer.from(datos);
        p += 46 + largoNombre + largoExtra + largoComentario;
    }
    return entradas;
}
