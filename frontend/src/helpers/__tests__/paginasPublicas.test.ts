import {
    codigoEnvioValido,
    contactoValido,
    normalizarCodigoEnvio,
    paginaDeUrl,
} from '../paginasPublicas';

describe('páginas públicas', () => {
    test('reconoce la página pedida en la URL', () => {
        expect(paginaDeUrl('?pagina=privacidad')).toBe('privacidad');
        expect(paginaDeUrl('?x=1&pagina=Terminos')).toBe('terminos');
        expect(paginaDeUrl('?pagina=arrepentimiento')).toBe('arrepentimiento');
        expect(paginaDeUrl('?pagina=eliminar-cuenta')).toBe('eliminar-cuenta');
        expect(paginaDeUrl('?pagina=admin')).toBeNull();
        expect(paginaDeUrl('')).toBeNull();
    });

    test('el contacto es un email o un teléfono', () => {
        expect(contactoValido('ana@mail.com')).toBe(true);
        expect(contactoValido('11 5555-0000')).toBe(true);
        expect(contactoValido('+54 9 11 5555 0000')).toBe(true);
        expect(contactoValido('ana@')).toBe(false);
        expect(contactoValido('12345')).toBe(false);
        expect(contactoValido('  ')).toBe(false);
    });

    test('el código del envío se acepta en minúsculas o con espacios', () => {
        expect(normalizarCodigoEnvio(' trk-2026-000123 ')).toBe('TRK-2026-000123');
        expect(codigoEnvioValido('trk-2026-000123')).toBe(true);
        expect(codigoEnvioValido('TRK-2026-123')).toBe(false);
    });
});
