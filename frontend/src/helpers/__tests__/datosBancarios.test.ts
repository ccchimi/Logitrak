import { cbuValido, cuitValido, formatearCuit } from '../datosBancarios';

// Números inventados que cumplen los dígitos verificadores.
describe('datos bancarios del chofer', () => {
    test('CBU/CVU con sus dos dígitos verificadores', () => {
        expect(cbuValido('0170099240000012345672')).toBe(true);
        expect(cbuValido('0170099 2 4000001234567 2')).toBe(true);
        expect(cbuValido('0170099240000012345673')).toBe(false);
        expect(cbuValido('123')).toBe(false);
    });

    test('CUIT/CUIL con verificador módulo 11', () => {
        expect(cuitValido('20-12345678-6')).toBe(true);
        expect(cuitValido('20123456781')).toBe(false);
        expect(formatearCuit('20123456786')).toBe('20-12345678-6');
    });
});
