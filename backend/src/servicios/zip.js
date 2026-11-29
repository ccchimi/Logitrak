// ZIP mínimo para la copia de los datos (pendiente #12), sin dependencias:
// usa el deflate y el CRC-32 de zlib. Las fotos ya vienen comprimidas, así que
// se guardan tal cual; el texto se comprime. Sin ZIP64: la exportación limita
// el tamaño total muy por debajo de los 4 GB.
import { crc32, deflateRawSync } from 'node:zlib';

const GUARDADO = 0;
const DEFLATE = 8;
const UTF8 = 0x0800;
const YA_COMPRIMIDOS = /\.(jpe?g|png|webp|heic|gif|pdf|zip)$/i;

function fechaDos(fecha) {
    const hora = (fecha.getHours() << 11) | (fecha.getMinutes() << 5) | Math.floor(fecha.getSeconds() / 2);
    const dia = ((fecha.getFullYear() - 1980) << 9) | ((fecha.getMonth() + 1) << 5) | fecha.getDate();
    return { hora, dia };
}

/**
 * Arma un ZIP con las entradas dadas ({ nombre, datos: Buffer }). Los nombres
 * van en UTF-8 y con "/" para las carpetas.
 */
export function crearZip(entradas, fecha = new Date()) {
    const { hora, dia } = fechaDos(fecha);
    const locales = [];
    const central = [];
    let desplazamiento = 0;

    for (const { nombre, datos } of entradas) {
        const nombreBytes = Buffer.from(nombre, 'utf8');
        const metodo = YA_COMPRIMIDOS.test(nombre) ? GUARDADO : DEFLATE;
        const contenido = metodo === DEFLATE ? deflateRawSync(datos) : datos;
        const crc = crc32(datos);

        const local = Buffer.alloc(30);
        local.writeUInt32LE(0x04034b50, 0);
        local.writeUInt16LE(20, 4);
        local.writeUInt16LE(UTF8, 6);
        local.writeUInt16LE(metodo, 8);
        local.writeUInt16LE(hora, 10);
        local.writeUInt16LE(dia, 12);
        local.writeUInt32LE(crc, 14);
        local.writeUInt32LE(contenido.length, 18);
        local.writeUInt32LE(datos.length, 22);
        local.writeUInt16LE(nombreBytes.length, 26);
        locales.push(local, nombreBytes, contenido);

        const cabecera = Buffer.alloc(46);
        cabecera.writeUInt32LE(0x02014b50, 0);
        cabecera.writeUInt16LE(20, 4);
        cabecera.writeUInt16LE(20, 6);
        cabecera.writeUInt16LE(UTF8, 8);
        cabecera.writeUInt16LE(metodo, 10);
        cabecera.writeUInt16LE(hora, 12);
        cabecera.writeUInt16LE(dia, 14);
        cabecera.writeUInt32LE(crc, 16);
        cabecera.writeUInt32LE(contenido.length, 20);
        cabecera.writeUInt32LE(datos.length, 24);
        cabecera.writeUInt16LE(nombreBytes.length, 28);
        cabecera.writeUInt32LE(desplazamiento, 42);
        central.push(cabecera, nombreBytes);

        desplazamiento += local.length + nombreBytes.length + contenido.length;
    }

    const directorio = Buffer.concat(central);
    const fin = Buffer.alloc(22);
    fin.writeUInt32LE(0x06054b50, 0);
    fin.writeUInt16LE(entradas.length, 8);
    fin.writeUInt16LE(entradas.length, 10);
    fin.writeUInt32LE(directorio.length, 12);
    fin.writeUInt32LE(desplazamiento, 16);

    return Buffer.concat([...locales, directorio, fin]);
}
