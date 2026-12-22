import { extraerSolicitud } from '../extraccionDatos';
import { intencion } from '../intenciones';
import { cargaNoPermitida } from '../restricciones';
import { sugerirPalabra } from '../catalogoMercancias';

test('compara una palabra corta solo por coincidencia exacta', () => {
    expect(sugerirPalabra('pe')).toBeUndefined();
    expect(cargaNoPermitida('pez')?.motivo).toBe('animales');
    expect(cargaNoPermitida('una figura de pez')).toBeNull();
});

test.each([
    ['tres cajas de ropa de 5 kg cada una', 3, 15, false],
    ['tres cajas de ropa que pesan 5 kg en total', 3, 5, false],
    ['tres cajas de aproximadamente 5 kg', 3, undefined, true],
    ['una caja con tres objetos de 5 kg', 1, undefined, true],
    ['una caja que pesa unos diez kilos', 1, 10, false],
    ['son dos paquetes de cinco kilos cada uno', 2, 10, false],
    ['dos bultos de 500 g cada uno', 2, 1, false],
    ['tres cajas de ropa y una bicicleta', undefined, undefined, false],
    ['dos cajas de libros y una de herramientas', 3, undefined, false],
    ['una caja con tres libros de 5 kg cada uno', 1, undefined, true],
] as const)('extrae %s', (texto, bultos, peso, ambiguo) => {
    expect(extraerSolicitud(texto)).toMatchObject({ bultos, peso, ambiguo });
});

test.each([
    ['Me equivoqué', 'editar'], ['Cambiar destino', 'editar'], ['Quiero cambiar la dirección', 'editar'],
    ['Cambiar lo que envío', 'editar'], ['Quiero volver atrás', 'atras'], ['Cancelar pedido', 'reiniciar'],
    ['Mostrar resumen', 'resumen'], ['Quiero empezar de nuevo', 'reiniciar'], ['Hablar con soporte', 'soporte'],
    ['No pesa 10, pesa 15 kilos', 'valor'], ['En realidad son tres cajas', 'valor'],
    ['Hola', 'consulta'], ['Gracias', 'consulta'], ['Adiós', 'consulta'], ['No sé cuánto pesa', 'consulta'],
    ['¿Qué cosas no puedo mandar?', 'consulta'], ['¿Cuánto sale?', 'consulta'], ['¿Tienen cadena de frío?', 'consulta'],
    ['¿Qué vehículos tienen?', 'consulta'], ['Necesito ayuda', 'consulta'], ['No sé las medidas', 'consulta'],
])('entiende %s', (texto, tipo) => expect(intencion(texto, 0).tipo).toBe(tipo));
