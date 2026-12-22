import type { CampoConversacion } from './types';
import { normalizar } from './nlp';

const campos: [RegExp, CampoConversacion][] = [
    [/\b(?:origen|retiro)\b/, 'origen'], [/\b(?:destino|entrega)\b/, 'destino'],
    [/\bpeso\b/, 'peso'], [/\bbultos?\b/, 'bultos'],
    [/\b(?:descripcion|carga|mercancia|producto|lo que envio)\b/, 'descripcion'],
    [/\blargo\b/, 'largo'], [/\bancho\b/, 'ancho'], [/\balto\b/, 'alto'],
];

const consultas: [RegExp, string[]][] = [
    [/^(?:hola|buenas|buen dia|buenas tardes|buenas noches)(?: boxy)?$/, ['¡Hola! Te ayudo con tu envío.', '¡Buenas! Sigamos con tu envío.']],
    [/^(?:gracias|muchas gracias|chau|adios|hasta luego)$/, ['¡Un gusto ayudarte!', '¡Gracias a vos!']],
    [/no se (?:cuanto pesa|el peso)|como (?:lo )?peso/, ['Pasame el peso total aproximado con el embalaje. Si pesás cada paquete por separado, sumá todos los pesos.']],
    [/no se (?:cuanto mide|las medidas)|como (?:mido|medir)/, ['Medí el largo, ancho y alto del paquete cerrado. Si no los sabés, podés saltar cada medida.']],
    [/(?:que (?:cosas )?(?:no )?puedo (?:mandar|enviar)|mercancias (?:prohibidas|permitidas))/, ['Enviamos objetos. Quedan excluidos personas, animales vivos, armas, municiones, explosivos, drogas, materiales peligrosos, efectivo, títulos, joyas y mercadería ilegal, robada o de contrabando.']],
    [/(?:tienen|hay|ofrecen|como funciona|que es).*(?:cadena de frio|refrigeracion)/, ['El cotizador exige una unidad con cadena de frío para productos refrigerados. La disponibilidad se verifica aparte.']],
    [/(?:que|hay|tienen|como).*(?:vehiculos?|flota)/, ['El cotizador compara moto, utilitario, furgón y camión según el peso, el volumen, los bultos y los requisitos.']],
    [/^(?:cuanto (?:cuesta|sale|vale)|precio|tarifa|como (?:se calcula|cotizan))/, ['El precio depende del recorrido, el peso facturable, los bultos, el horario y el manejo. Revisamos el resumen antes de cotizar.']],
    [/^(?:ayuda|necesito ayuda|como funciona.*|que hago|que podes hacer)$/, ['Te guío paso a paso. Podés escribir “cambiar peso”, “mostrar resumen” o “hablar con soporte”.']],
];

export function intencion(entrada: string, turno: number) {
    const texto = normalizar(entrada).replace(/[¡!¿?.]/g, '').trim();
    if (/^(?:cancelar(?: (?:pedido|envio|cotizacion))?|(?:quiero )?(?:nueva cotizacion|empezar de nuevo|reiniciar|volver a empezar))$/.test(texto)) return { tipo: 'reiniciar' } as const;
    if (/^(?:(?:quiero )?hablar con |necesito )?soporte$/.test(texto)) return { tipo: 'soporte' } as const;
    if (/^(?:mostrar |ver )?resumen$/.test(texto)) return { tipo: 'resumen' } as const;
    if (/^(?:quiero )?(?:volver atras|atras)$/.test(texto)) return { tipo: 'atras' } as const;
    const peso = normalizar(entrada).match(/^(?:no pesa [\d.,]+(?: kg| kilos)?,? |en realidad )pesa (.+)$/);
    if (peso) return { tipo: 'valor', campo: 'peso', valor: peso[1] } as const;
    const bultos = texto.match(/^en realidad son (.+) (?:cajas?|bultos?|paquetes?)$/);
    if (bultos) return { tipo: 'valor', campo: 'bultos', valor: bultos[1] } as const;
    if (/^(?:quiero )?(?:cambiar|corregir|editar|me equivoque|modificar)\b/.test(texto)) {
        return { tipo: 'editar', campo: campos.find(([patron]) => patron.test(texto))?.[1], texto } as const;
    }
    const respuesta = consultas.find(([patron]) => patron.test(texto))?.[1];
    if (respuesta) return { tipo: 'consulta', mensaje: respuesta[turno % respuesta.length] } as const;
    return { tipo: 'dato' } as const;
}
