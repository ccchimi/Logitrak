import { MINIMOS_ARS } from '../conocimiento';
import { cotizarSync } from '../tarifas';

function cotizar() {
    const r = cotizarSync({
        origen: 'Av. Corrientes 1300, CABA', destino: 'Av. Santa Fe 3200, CABA',
        pesoKg: 3, bultos: 1, descripcionCarga: 'sobre con documentos',
        fecha: new Date(2026, 9, 14, 14), distanciaPorCalleKm: 5,
    });
    if (!r.exito) throw new Error(r.motivo);
    return r.cotizacion;
}

afterEach(() => jest.restoreAllMocks());

test('compara precios finales y desglosa el mínimo sin cobrarlo dos veces', () => {
    jest.replaceProperty(MINIMOS_ARS, 'moto', 15000);
    jest.replaceProperty(MINIMOS_ARS, 'utilitario', 35000);
    jest.replaceProperty(MINIMOS_ARS, 'furgon', 55000);
    jest.replaceProperty(MINIMOS_ARS, 'camion', 90000);
    const viaje = cotizar();
    expect(viaje.vehiculo.id).toBe('moto');
    expect(viaje.precio).toBe(15000);
    expect(viaje.desglose.reduce((suma, linea) => suma + linea.monto, 0)).toBe(viaje.precio);
});

test('si el piso de moto supera el precio de un utilitario elige el utilitario', () => {
    jest.replaceProperty(MINIMOS_ARS, 'moto', 15000);
    jest.replaceProperty(MINIMOS_ARS, 'utilitario', 0);
    expect(cotizar().vehiculo.id).toBe('utilitario');
});

test('un mínimo inferior al precio no altera el importe', () => {
    jest.replaceProperty(MINIMOS_ARS, 'moto', 0);
    const normal = cotizar();
    jest.replaceProperty(MINIMOS_ARS, 'moto', 50);
    expect(cotizar().precio).toBe(normal.precio);
});

test.each([-50, 1234, NaN])('rechaza un mínimo de moto inválido (%s)', minimo => {
    jest.replaceProperty(MINIMOS_ARS, 'moto', minimo);
    expect(cotizar).toThrow('Mínimo inválido para moto');
});
