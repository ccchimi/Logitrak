import { cargaNoPermitida } from '../cargas';
import { interpretarRespuesta } from '../conversacion';

describe('Boxy: lo que Logitrak no transporta', () => {
    test.each([
        ['quiero transportar personas', 'personas'],
        ['2 pasajeros', 'personas'],
        ['me llevás al aeropuerto?', 'personas'],
        ['a mi hijo', 'personas'],
        ['un niño', 'personas'],
        ['mi perro', 'animales'],
        ['un gato vivo', 'animales'],
        ['una pistola', 'armas'],
        ['fuegos artificiales', 'armas'],
        ['marihuana', 'drogas'],
        ['dinero en efectivo', 'dinero'],
    ])('rechaza "%s" (%s)', (texto, motivo) => {
        expect(cargaNoPermitida(texto)?.motivo).toBe(motivo);
    });

    test.each([
        'una caja con libros',
        'documentos personales',
        'comida para perro',
        'una cucha para mi gato',
        'ropa de bebé',
        'una pistola de agua de juguete',
        'un sillón',
        'tres paquetes chicos',
        'repuestos de auto',
        'una billetera de cuero',
    ])('acepta "%s"', (texto) => {
        expect(cargaNoPermitida(texto)).toBeNull();
    });

    test('en la conversación, rechaza y vuelve a pedir la descripción', () => {
        const r = interpretarRespuesta('descripcion', 'quiero llevar a dos personas');
        expect(r.resultado).toBe('rechazado');
        if (r.resultado === 'rechazado') expect(r.mensajeBot).toMatch(/no personas/);
        expect(interpretarRespuesta('descripcion', 'una caja con ropa').resultado).toBe('aceptado');
    });
});
