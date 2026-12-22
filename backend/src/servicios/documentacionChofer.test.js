import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
    avisoQueCorresponde,
    categoriaHabilita,
    estadoDocumentacion,
    hoyArgentina,
    patenteValida,
    problemaDelDocumento,
    puedeEximirVtv,
    sumarDias,
    vencimientoDe,
} from './documentacionChofer.js';

const HOY = '2026-12-22';
const doc = (tipo, extra = {}) => ({ tipo, estado: 'aprobado', vence_en: null, ...extra });
const completos = () => ['licencia', 'cedula', 'seguro', 'vtv', 'antecedentes', 'arca'].map((t) => doc(t));

describe('documentación del chofer', () => {
    test('la categoría de la licencia tiene que habilitar el vehículo', () => {
        assert.equal(categoriaHabilita('moto', 'A'), true);
        assert.equal(categoriaHabilita('moto', 'B1'), false, 'la moto solo con clase A');
        assert.equal(categoriaHabilita('utilitario', 'B1'), true);
        assert.equal(categoriaHabilita('furgon', 'C1'), true, 'las clases superiores incluyen la B');
        assert.equal(categoriaHabilita('utilitario', 'A'), false);
        assert.equal(categoriaHabilita('camion', 'B1'), false);
        assert.equal(categoriaHabilita('camion', 'C2'), true);
        assert.equal(categoriaHabilita('nave', 'B1'), false);
    });

    test('patentes argentinas de autos y motos, viejas y del Mercosur', () => {
        for (const p of ['ABC123', 'ab 123 cd', 'AB-123-CD', '123ABC', 'A123BCD']) assert.equal(patenteValida(p), true, p);
        for (const p of ['', 'AB12CD', 'ABCD123', '1234567', 'A12BCD']) assert.equal(patenteValida(p), false, p);
    });

    test('rechaza documentos vencidos, licencias que no habilitan y certificados viejos', () => {
        assert.match(problemaDelDocumento('licencia', { categoria: 'B1', venceEn: HOY }, { hoy: HOY }), /vencido/);
        assert.match(problemaDelDocumento('licencia', { categoria: 'B1', venceEn: '2027-01-01' }, { vehiculoId: 'moto', hoy: HOY }), /clase A/);
        assert.match(problemaDelDocumento('licencia', { categoria: 'A', venceEn: '2027-01-01' }, { vehiculoId: 'camion', hoy: HOY }), /no habilita/);
        assert.equal(problemaDelDocumento('licencia', { categoria: 'C1', venceEn: '2027-01-01' }, { vehiculoId: 'utilitario', hoy: HOY }), null);
        assert.match(problemaDelDocumento('seguro', { venceEn: '2026-02-30' }, { hoy: HOY }), /no es válida/);
        assert.match(problemaDelDocumento('antecedentes', { emitidoEn: '2026-09-01' }, { hoy: HOY }), /90 días/);
        assert.match(problemaDelDocumento('antecedentes', { emitidoEn: '2026-12-30' }, { hoy: HOY }), /futura/);
        assert.equal(problemaDelDocumento('antecedentes', { emitidoEn: '2026-12-01' }, { hoy: HOY }), null);
        assert.equal(problemaDelDocumento('vtv', { exenta: true }, { hoy: HOY }), null);
        assert.match(problemaDelDocumento('vtv', {}, { hoy: HOY }), /vencimiento/);
    });

    test('la VTV se exime solo a un vehículo de hasta 3 años', () => {
        assert.equal(puedeEximirVtv(2024, HOY), true);
        assert.equal(puedeEximirVtv(2023, HOY), true);
        assert.equal(puedeEximirVtv(2022, HOY), false);
        assert.equal(puedeEximirVtv(null, HOY), false);
    });

    test('vencimiento guardado: los antecedentes se renuevan al año', () => {
        assert.equal(vencimientoDe('antecedentes', { emitidoEn: '2026-12-01' }), '2027-12-01');
        assert.equal(vencimientoDe('licencia', { venceEn: '2030-05-01' }), '2030-05-01');
        assert.equal(vencimientoDe('vtv', { exenta: true, venceEn: '2030-05-01' }), null);
        assert.equal(vencimientoDe('cedula', {}), null);
        assert.equal(vencimientoDe('arca', {}), null);
    });

    test('completa y vigente: puede trabajar', () => {
        const e = estadoDocumentacion(completos(), { hoy: HOY });
        assert.equal(e.completa, true);
        assert.equal(e.puedeTrabajar, true);
        assert.equal(e.bloqueo, null);
    });

    test('un documento vencido o rechazado bloquea las ofertas, aunque la documentación no sea obligatoria', () => {
        const vencida = completos().map((d) => (d.tipo === 'seguro' ? { ...d, vence_en: HOY } : d));
        const e = estadoDocumentacion(vencida, { hoy: HOY, obligatoria: false });
        assert.deepEqual(e.vencidos, ['seguro']);
        assert.match(e.bloqueo, /vencida \(Seguro del vehículo\)/);

        const rechazada = completos().map((d) => (d.tipo === 'licencia' ? { ...d, estado: 'rechazado' } : d));
        assert.match(estadoDocumentacion(rechazada, { hoy: HOY }).bloqueo, /rechazó un documento \(Licencia/);
    });

    test('incompleta: bloquea solo a los choferes nuevos; a los anteriores les avisa', () => {
        const parcial = [doc('licencia'), doc('cedula')];
        assert.equal(estadoDocumentacion(parcial, { hoy: HOY, obligatoria: true }).puedeTrabajar, false);
        const legado = estadoDocumentacion([], { hoy: HOY, obligatoria: false });
        assert.equal(legado.puedeTrabajar, true);
        assert.equal(legado.faltantes.length, 6);
    });

    test('lo que vence en 30 días o menos figura como por vencer; un pendiente no bloquea', () => {
        const docs = completos().map((d) => (d.tipo === 'licencia' ? { ...d, vence_en: '2027-01-10', estado: 'pendiente' } : d));
        const e = estadoDocumentacion(docs, { hoy: HOY });
        assert.deepEqual(e.porVencer, ['licencia']);
        assert.deepEqual(e.pendientes, ['licencia']);
        assert.equal(e.puedeTrabajar, true);
    });

    test('avisos de vencimiento a 30 días, a 7 días y al vencer, una sola vez cada uno', () => {
        assert.equal(avisoQueCorresponde({ vence_en: '2027-03-01' }, HOY), null);
        assert.equal(avisoQueCorresponde({ vence_en: '2027-01-15' }, HOY), '30');
        assert.equal(avisoQueCorresponde({ vence_en: '2027-01-15', aviso_30_en: new Date() }, HOY), null);
        assert.equal(avisoQueCorresponde({ vence_en: '2026-12-27', aviso_30_en: new Date() }, HOY), '7');
        assert.equal(avisoQueCorresponde({ vence_en: '2026-12-27', aviso_7_en: new Date() }, HOY), null);
        assert.equal(avisoQueCorresponde({ vence_en: HOY, aviso_7_en: new Date() }, HOY), 'vencido');
        assert.equal(avisoQueCorresponde({ vence_en: HOY, aviso_vencido_en: new Date() }, HOY), null);
        assert.equal(avisoQueCorresponde({ vence_en: null }, HOY), null);
    });

    test('fechas: hoy en la Argentina y suma de días', () => {
        assert.equal(hoyArgentina(new Date('2026-12-23T02:00:00Z')), '2026-12-22', 'a las 23 de Buenos Aires todavía es el 22');
        assert.equal(sumarDias('2026-12-30', 3), '2027-01-02');
    });
});
