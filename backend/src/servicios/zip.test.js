import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crc32 } from 'node:zlib';
import { crearZip } from './zip.js';
import { leerZip } from '../integracion/storageFalso.js';

test('el .zip guarda cada archivo con su nombre y su contenido', () => {
    const foto = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
    const texto = Buffer.from('{"hola":"señor"}\n'.repeat(50), 'utf8');
    const zip = crearZip([
        { nombre: 'datos.json', datos: texto },
        { nombre: 'archivos/entregas/ENV-1.jpg', datos: foto },
        { nombre: 'archivos/soporte/TK-1-recibo de pago.pdf', datos: Buffer.alloc(0) },
    ]);

    const leido = leerZip(zip);
    assert.deepEqual(Object.keys(leido), ['datos.json', 'archivos/entregas/ENV-1.jpg', 'archivos/soporte/TK-1-recibo de pago.pdf']);
    assert.deepEqual(leido['datos.json'], texto);
    assert.deepEqual(leido['archivos/entregas/ENV-1.jpg'], foto);
    assert.equal(leido['archivos/soporte/TK-1-recibo de pago.pdf'].length, 0);
});

test('comprime el texto, guarda las fotos tal cual y anota el CRC-32', () => {
    const texto = Buffer.from('a'.repeat(10000));
    const foto = Buffer.alloc(500, 7);
    const zip = crearZip([
        { nombre: 'datos.json', datos: texto },
        { nombre: 'f.jpg', datos: foto },
    ]);
    // Cabecera local del primer archivo: método 8 (deflate) y CRC del original.
    assert.equal(zip.readUInt32LE(0), 0x04034b50);
    assert.equal(zip.readUInt16LE(8), 8);
    assert.equal(zip.readUInt32LE(14), crc32(texto));
    assert.ok(zip.readUInt32LE(18) < texto.length, 'el texto queda comprimido');
    // La foto va guardada (método 0).
    const segunda = 30 + 'datos.json'.length + zip.readUInt32LE(18);
    assert.equal(zip.readUInt16LE(segunda + 8), 0);
    assert.equal(zip.readUInt32LE(segunda + 18), foto.length);
});
