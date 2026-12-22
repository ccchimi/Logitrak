import { analizarCarga, type Objeto } from './cargas';
import { CONFIG_OPERATIVA } from './conocimiento';
import { datosFisicos } from './extraccionDatos';
import { normalizar } from './nlp';
import type { CodigoProblema, DimensionesCm, ProblemaDeteccion, SolicitudCotizacion } from './types';

function problema(codigo: CodigoProblema, mensaje: string): ProblemaDeteccion {
    return { codigo, mensaje, severidad: 'critica' };
}

function medidas(dimensiones?: DimensionesCm) {
    const lados = [dimensiones?.largo, dimensiones?.ancho, dimensiones?.alto].filter((v): v is number => v !== undefined);
    const max = CONFIG_OPERATIVA.limites.dimensionMaxCm;
    if (lados.some(v => !Number.isFinite(v) || v < 0.1 || v > max)) {
        return problema('dimension_fuera_de_rango', 'Revisá las medidas. Cada lado debe ser positivo y de hasta ' + max + ' cm.');
    }
    return lados;
}

function medidasAtipicas(objetos: Objeto[], texto: string, lados: number[]) {
    const pulgadas = texto.match(/\b(\d{2,3}) *(?:pulgadas?|["″])/);
    const diagonal = pulgadas && objetos.some(o => o.ficha.nombre === 'televisor') ? Number(pulgadas[1]) * 2.54 : 0;
    const ladoDeclarado = texto.match(/\b(?:caja|bicicleta|bici) de (\d+) cm\b/);
    const lado = ladoDeclarado ? Number(ladoDeclarado[1]) : Math.max(...lados);
    if (ladoDeclarado || lados.length === 3) {
        const corto = objetos.some(o => o.ficha.ladoCm && lado < o.ficha.ladoCm);
        if (corto || diagonal > Math.sqrt(3) * lado) {
            return problema('dimensiones_incoherentes', 'Las medidas parecen pequeñas para esa carga. Revisá los lados o aclarame si es una miniatura.');
        }
    }
}

function pesoAtipico(objetos: Objeto[], peso: number) {
    const minimo = objetos.reduce((suma, o) => suma + (o.ficha.kg?.[0] ?? 0) * o.cantidad, 0);
    const referencia = objetos.find(o => o.ficha.kg);
    if (!referencia?.ficha.kg) return;
    const maximo = referencia.ficha.kg[1] * referencia.cantidad;
    const solo = objetos.every(o => o === referencia || o.ficha.categoria === 'documentos');
    if (peso < minimo || (solo && peso > maximo)) {
        const detalle = referencia.ficha.nombre === 'heladera' ? ' ¿Es portátil o una miniatura?' : ' ¿Querés corregir el peso o la descripción?';
        return problema('peso_incoherente', 'El peso parece atípico para ' + referencia.nombre + '.' + detalle);
    }
}

function contrastar(texto: string, peso: number, bultos: number) {
    const datos = datosFisicos(texto);
    if (datos.bultos !== undefined && datos.bultos !== bultos) {
        return problema('bultos_invalido', 'La cantidad de paquetes de la descripción no coincide con los bultos. Revisá ambos datos.');
    }
    if (datos.ambiguo || (datos.peso !== undefined && Math.abs(datos.peso - peso) > 0.005)) {
        return problema('peso_incoherente', 'Revisá el peso unitario y el total. Indicá el peso total por separado.');
    }
}

const codigos = {
    prohibido: 'carga_no_permitida', revision: 'carga_restringida',
    aclaracion: 'carga_requiere_aclaracion', confirmacion: 'carga_requiere_aclaracion',
} as const;

export function validarCarga(solicitud: SolicitudCotizacion) {
    const { pesoKg, bultos, dimensiones, descripcionCarga } = solicitud;
    const lados = medidas(dimensiones);
    if (!Array.isArray(lados)) return lados;
    const analisis = analizarCarga(descripcionCarga ?? '');
    const { estado, mensaje, perfil, objetos } = analisis;
    if (estado !== 'permitido' && estado !== 'restringido') return problema(codigos[estado], mensaje);
    const texto = normalizar(perfil.descripcion);
    const contradiccion = contrastar(texto, pesoKg, bultos);
    if (contradiccion) return contradiccion;
    const fisica = pesoAtipico(objetos, pesoKg) ?? medidasAtipicas(objetos, texto, lados);
    if (fisica) return fisica;
    return { perfil, lenguaje: analisis.lenguaje, fisica: lados.length === 3 ? 95 : 85 };
}
