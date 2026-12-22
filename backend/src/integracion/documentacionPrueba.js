// Carga la documentación completa de un chofer de prueba (licencia, cédula,
// seguro, VTV, antecedentes y ARCA), para que pueda recibir ofertas.
import assert from 'node:assert/strict';
import { hoyArgentina, sumarDias } from '../servicios/documentacionChofer.js';

export const FOTO_DOC = `data:image/jpeg;base64,${Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200)]).toString('base64')}`;

export function cuitDePrueba(base = '2012345678') {
    const pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
    const suma = pesos.reduce((s, p, i) => s + p * Number(base[i]), 0);
    const v = 11 - (suma % 11);
    if (v === 10) return cuitDePrueba(String(Number(base) + 1));
    return `${base}${v === 11 ? 0 : v}`;
}

const CATEGORIA = { moto: 'A', utilitario: 'B1', furgon: 'B1', camion: 'C2' };

export function documentosDePrueba(vehiculoId = 'utilitario', hoy = hoyArgentina()) {
    const enUnAnio = sumarDias(hoy, 365);
    return {
        licencia: { categoria: CATEGORIA[vehiculoId] ?? 'B1', venceEn: enUnAnio, fotoBase64: FOTO_DOC },
        cedula: { patente: vehiculoId === 'moto' ? 'A123BCD' : 'AB123CD', marcaModelo: 'Renault Kangoo', anio: 2019, fotoBase64: FOTO_DOC },
        seguro: { aseguradora: 'La Segunda', poliza: 'POL-12345', venceEn: enUnAnio, usoComercial: true, fotoBase64: FOTO_DOC },
        vtv: { venceEn: enUnAnio, fotoBase64: FOTO_DOC },
        antecedentes: { emitidoEn: sumarDias(hoy, -10), fotoBase64: FOTO_DOC },
        arca: { cuit: cuitDePrueba(), condicion: 'monotributo', fotoBase64: FOTO_DOC },
    };
}

export async function cargarDocumentacion(e, token, vehiculoId = 'utilitario') {
    for (const [tipo, cuerpo] of Object.entries(documentosDePrueba(vehiculoId))) {
        const r = await e.http('put', `/api/choferes/yo/documentacion/${tipo}`, { token }).send(cuerpo);
        assert.equal(r.status, 200, `${tipo}: ${JSON.stringify(r.body)}`);
    }
}
