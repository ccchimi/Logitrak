import { CATEGORIAS_CARGA } from './conocimiento';
import { normalizar, tokenizar } from './nlp';
import { NivelConfianza, PerfilCarga } from './types';

function nivelDesdePuntaje(puntaje: number): NivelConfianza {
    if (puntaje >= 75) return 'alta';
    if (puntaje >= 50) return 'media';
    return 'baja';
}

export function clasificarCarga(descripcion: string): PerfilCarga {
    const texto = normalizar(descripcion);
    const tokens = new Set(tokenizar(descripcion));

    let mejor = CATEGORIAS_CARGA.find((c) => c.id === 'general')!;
    let mejorEvidencia = 0;

    for (const categoria of CATEGORIAS_CARGA) {
        let evidencia = 0;

        for (const indicador of categoria.indicadores) {
            if (indicador.includes(' ')) {
                if (texto.includes(indicador)) evidencia += 2;
            } else if (tokens.has(indicador)) {
                evidencia += 2;
            } else if (indicador.length >= 5 && texto.includes(indicador)) {
                evidencia += 1;
            }
        }

        if (evidencia > mejorEvidencia) {
            mejorEvidencia = evidencia;
            mejor = categoria;
        }
    }

    const sinDescripcion = texto.length < 3;
    const puntaje = sinDescripcion
        ? 20
        : mejorEvidencia === 0
          ? 40
          : Math.min(95, 55 + mejorEvidencia * 12);

    return {
        descripcion: descripcion.trim() || 'Carga sin descripción',
        categoria: mejor.id,
        etiqueta: mejor.etiqueta,
        recargoPct: mejor.recargoPct,
        requisitos: [...mejor.requisitos],
        capacidadRequerida: mejor.capacidadRequerida,
        puntaje,
        confianza: nivelDesdePuntaje(puntaje),
    };
}

// Lo que Logitrak no transporta (términos y condiciones, sección 8). Boxy lo
// rechaza antes de cotizar y explica por qué, en lugar de tratarlo como carga
// general. Las palabras se buscan enteras y con excepciones para no frenar
// cosas válidas como "comida para perro" o "documentos personales".
export type MotivoNoPermitido = 'personas' | 'animales' | 'armas' | 'drogas' | 'dinero';

const NO_PERMITIDO: { motivo: MotivoNoPermitido; patrones: RegExp[]; excepto?: RegExp[]; mensaje: string }[] = [
    {
        motivo: 'personas',
        patrones: [
            /\b(personas?|pasajer[oa]s?|gente|acompanantes?|ninos?|ninas?|nenes?|nenas?|bebes?)\b/,
            /\b(llevarme|llevame|llevarnos|trasladarme|trasladarnos)\b/,
            /\bme (llevas|llevan|lleva)\b/,
            /\b(un|una) (hombre|mujer|senor|senora|adulto|adulta)\b/,
            /\b(mi|mis) (hij[oa]s?|mama|papa|abuel[oa]s?|novi[oa]|amig[oa]s?|familia)\b/,
        ],
        excepto: [/\b(ropa|juguetes?|cochecito|carrito|silla|cuna|libros?|util(es)?|panales?) (de|para) (bebes?|ninos?|ninas?|chicos|nenes?)\b/, /\bcosas de\b/],
        mensaje:
            'Logitrak transporta cargas y paquetes, no personas. Si querés mandar algo, contame qué es (por ejemplo: "una caja con ropa" o "un sillón").',
    },
    {
        motivo: 'animales',
        patrones: [/\b(perros?|perritos?|gatos?|gatitos?|mascotas?|animales?|caballos?|vacas?|aves?|pajaros?|loros?|conejos?|tortugas?|peces|hamsters?)\b/],
        excepto: [
            /\b(comida|alimento|balanceado|cucha|cama|juguetes?|correa|piedras|arena|accesorios|jaula vacia|pecera vacia) (para|de)\b/,
            /\b(peluche|de juguete|disecad[oa])\b/,
        ],
        mensaje:
            'No transportamos animales vivos: es parte de lo que no se puede enviar según los términos. Si es algo para tu mascota (comida, una cucha, accesorios), contámelo así.',
    },
    {
        motivo: 'armas',
        patrones: [/\b(armas?|pistolas?|revolver|rifles?|escopetas?|municion(es)?|balas|explosivos?|polvora|granadas?|pirotecnia|fuegos artificiales)\b/],
        excepto: [/\b(de juguete|de agua|de airsoft de juguete)\b/],
        mensaje:
            'No transportamos armas, municiones, explosivos ni pirotecnia. Si necesitás mandar otra cosa, contame qué es.',
    },
    {
        motivo: 'drogas',
        patrones: [/\b(drogas?|marihuana|porro|cocaina|estupefacientes?|faso)\b/],
        mensaje: 'No transportamos drogas ni sustancias prohibidas. Si necesitás mandar otra cosa, contame qué es.',
    },
    {
        motivo: 'dinero',
        patrones: [/\b(dinero en efectivo|plata en efectivo|efectivo|billetes|dolares|pesos en efectivo)\b/],
        excepto: [/\b(billetera|billeteras) (vacia|de cuero)\b/],
        mensaje:
            'No transportamos dinero en efectivo, títulos ni joyas. Para pagos usá una transferencia. Si necesitás mandar otra cosa, contame qué es.',
    },
];

export function cargaNoPermitida(descripcion: string): { motivo: MotivoNoPermitido; mensaje: string } | null {
    const texto = normalizar(descripcion).replace(/ñ/g, 'n');
    for (const regla of NO_PERMITIDO) {
        if (!regla.patrones.some((p) => p.test(texto))) continue;
        if (regla.excepto?.some((p) => p.test(texto))) continue;
        return { motivo: regla.motivo, mensaje: regla.mensaje };
    }
    return null;
}
