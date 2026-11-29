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

    const servidor = http.createServer(async (req, res) => {
        const camino = decodeURIComponent(req.url.split('?')[0]);
        const cuerpo = await leer(req);
        pedidos.push(`${req.method} ${camino}`);
        const json = (status, datos) => {
            res.writeHead(status, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(datos));
        };
        const noEsta = () => json(400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
        const objeto = `/storage/v1/object/${bucket}/`;
        const firma = `/storage/v1/object/sign/${bucket}/`;

        if (req.method === 'GET' && camino === `/storage/v1/bucket/${bucket}`) {
            return json(200, { id: bucket, name: bucket, public: false });
        }
        if (req.method === 'POST' && camino.startsWith(firma)) {
            const ruta = camino.slice(firma.length);
            return archivos.has(ruta) ? json(200, { signedURL: `/object/sign/${bucket}/${ruta}?token=falso` }) : noEsta();
        }
        if (req.method === 'POST' && camino.startsWith(objeto)) {
            const ruta = camino.slice(objeto.length);
            archivos.set(ruta, { datos: cuerpo, tipo: req.headers['content-type'] });
            return json(200, { Id: ruta, Key: `${bucket}/${ruta}` });
        }
        if (req.method === 'GET' && camino.startsWith(objeto)) {
            const archivo = archivos.get(camino.slice(objeto.length));
            if (!archivo) return noEsta();
            res.writeHead(200, { 'Content-Type': archivo.tipo ?? 'application/octet-stream' });
            return res.end(archivo.datos);
        }
        if (req.method === 'DELETE' && camino === `/storage/v1/object/${bucket}`) {
            const { prefixes = [] } = JSON.parse(cuerpo.toString() || '{}');
            const borrados = prefixes.filter((r) => archivos.delete(r));
            return json(200, borrados.map((name) => ({ name })));
        }
        return json(404, { message: `Ruta no simulada: ${req.method} ${camino}` });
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
        guardar: (ruta, datos, tipo = 'image/jpeg') => archivos.set(ruta, { datos: Buffer.from(datos), tipo }),
        cerrar: () => new Promise((r) => servidor.close(r)),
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
