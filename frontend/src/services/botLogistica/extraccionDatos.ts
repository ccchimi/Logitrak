import { extraerNumero, normalizar } from './nlp';

const UNIDAD = /\b(?:kgs?|kilos?|kilogramos?|gramos?|grs?|g|tn|toneladas?)\b/gi;

function pesosEn(texto: string) {
    const compacto = texto.replace(/(\d)([a-z])/gi, '$1 $2');
    const pesos: number[] = [];
    const descripcion = compacto.replace(UNIDAD, (unidad, posicion) => {
        const previo = compacto.slice(0, posicion).trimEnd().split(' ').pop() ?? '';
        const numero = extraerNumero(previo + ' ' + unidad, 'peso');
        if (!numero || !numero.unidadDetectada) return unidad;
        pesos.push(numero.valor);
        return '|';
    }).replace(/\S{1,24} \|/g, '|');
    return { pesos, descripcion };
}
const PAQUETE = /\b(\d+|[a-z]+) (?:caja|bulto|paquete|pallet|bolsa)s?\b/g;
const RUTA = /(?:^|\s)desde (.+?) (?:hasta|a) (.+)$/i;

export function cantidadDe(palabra: string) {
    return extraerNumero(palabra)?.valor;
}

function pesoAmbiguo(frase: string, pesos: number[], unitario: boolean, total: boolean, varios: boolean, bultos?: number) {
    const anidados = /\b(?:caja|bulto|paquete)s? con (?:\d+|dos|tres|cuatro|cinco|veinte) \w+s\b/.test(frase);
    if (unitario && (anidados || !bultos || total)) return true;
    return pesos.length > 1 || (!unitario && !total && (varios || (bultos ?? 0) > 1));
}

function contarPaquetes(frase: string) {
    const partes = frase.split(/, | y | \+ /);
    const paquetes: number[] = [];
    for (const parte of partes) {
        const cantidad = [...parte.matchAll(PAQUETE)].map(m => cantidadDe(m[1])).find(n => n !== undefined);
        if (cantidad !== undefined) {
            paquetes.push(cantidad);
            continue;
        }
        const elipsis = parte.match(/^(\d+|[a-z]+) de \w+/);
        if (!elipsis || !paquetes.length) return;
        const adicionales = cantidadDe(elipsis[1]);
        if (!adicionales) return;
        paquetes.push(adicionales);
    }
    return paquetes.reduce((a, b) => a + b, 0);
}

export function datosFisicos(texto: string) {
    const frase = normalizar(texto);
    const bultos = contarPaquetes(frase);
    const { pesos, descripcion } = pesosEn(frase);
    const unitario = /\bcada (?:un[oa]|caja|paquete|bulto|pieza)\b/.test(frase);
    const total = /\b(?:en total|peso total|en conjunto)\b/.test(frase);
    const varios = /\b(?:[2-9]|\d{2,}|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|veinte) \w+s\b/.test(descripcion);
    const ambiguo = pesoAmbiguo(frase, pesos, unitario, total, varios, bultos);
    const factor = unitario ? bultos : 1;
    const peso = pesos.length === 1 && !ambiguo ? pesos[0] * (factor ?? 1) : undefined;
    return { bultos, peso, unitario: unitario && !ambiguo ? pesos[0] : undefined, ambiguo: ambiguo && pesos.length > 0, pesos };
}

export function extraerSolicitud(original: string) {
    const ruta = RUTA.exec(original.trim());
    const carga = original.slice(0, ruta?.index).trim().replace(/^(?:(?:quiero|necesito|tengo que) )?(?:mandar|enviar|transportar|llevar) +/i, '');
    const datos = datosFisicos(carga);
    const descripcion = pesosEn(carga).descripcion
        .replace(/(?: de| que pesan?| pesan?)? (?:unos? |aproximadamente )?\|/gi, ' |')
        .replace(/ ?\|(?: cada (?:un[oa]|caja|paquete|bulto)| en total)?/gi, '').trim();
    return { ...datos, descripcion, origen: ruta?.[1], destino: ruta?.[2] };
}
