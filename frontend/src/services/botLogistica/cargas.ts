import { buscarFamilia, sugerirPalabra, type Familia } from './catalogoMercancias';
import { CATEGORIAS_CARGA } from './conocimiento';
import { cantidadDe } from './extraccionDatos';
import { esTextoIlegible, normalizar, tokenizar } from './nlp';
import { cargaNoPermitida, partesDeCarga, terminoRestringido } from './restricciones';
import type { CategoriaCarga, CategoriaCargaId, PerfilCarga } from './types';

export { cargaNoPermitida, type MotivoNoPermitido } from './restricciones';

type Estado = 'permitido' | 'aclaracion' | 'confirmacion' | 'restringido' | 'prohibido' | 'revision';
export type Objeto = { nombre: string; cantidad: number; ficha: Familia };
type Decision = { estado: Estado; mensaje: string; sugerencia?: string; opciones?: string[] };
const aclarar = (mensaje: string, opciones?: string[]): Decision => ({ estado: 'aclaracion', mensaje, opciones });
const revision = (mensaje: string): Decision => ({ estado: 'revision', mensaje, opciones: ['Hablar con soporte', 'Cambiar descripción'] });
const generica = '¿Qué objeto querés enviar? Contame qué es y de qué material está hecho.';
const temperaturas = ['Temperatura ambiente', 'Refrigerado', 'Congelado', 'No estoy seguro'];
const frio = /\b(?:refrigerad|congelad|cadena de frio|pereceder|fresc|helado|pescado|carne|lacteo|yogur|queso)/;
const envase = /\b((?:caja|paquete|bulto|pallet|bolsa|regalo|jaula|pecera|acuario|transportadora)s?)\b/;
const ignorar = new Set([
    'a al el la lo los las de del mi mis su sus un una unos unas en con para es son se que me par cada uno',
    'quiero necesito mandar enviar llevar transportar tengo enviarle gustaria quisiera debo traslado envio trasladar transporto',
    'pesa pesan kg kilos total aproximadamente aprox encomienda pequeno pequena grande muy nuevo nueva usados usadas usada usado',
    'cajita producto productos material algun',
].join(' ').split(' '));

function identificar(parte: string) {
    const tokens = tokenizar(parte);
    const objetos: Objeto[] = [];
    for (let i = 0; i < tokens.length; i++) {
        const hallazgo = buscarFamilia(tokens, i);
        if (!hallazgo) continue;
        const { ficha, nombre, largo } = hallazgo;
        const cantidad = cantidadDe(tokens[i - 1] ?? '') ?? 1;
        objetos.push({ nombre, cantidad, ficha });
        i += largo - 1;
    }
    if (objetos.some(o => o.nombre === 'miniatura') && !parte.includes(' con ')) {
        return objetos.filter(o => o.nombre === 'miniatura');
    }
    return objetos;
}

function condiciones(parte: string): Decision | undefined {
    if (/\b(?:(?:medicament|medicin|farmac|vacuna|biologic|muestra|quirurgic)\w*|insumos? medicos?|sangre|laboratorio|autorizacion especial)\b/.test(parte)) {
        return revision('Consultá con soporte las condiciones de transporte y las autorizaciones sanitarias antes de cotizar.');
    }
    if (/\b(?:(?:pintura|solvente|bateria|plaguicida|perfume)s?|quimic\w*|gas|aerosol(?:es)?|lavandina|valores|joyeria)\b/.test(parte)) {
        return revision('Necesitamos revisar la composición, los riesgos y la documentación con soporte antes de cotizar.');
    }
    if (/\b(?:auto|automovil|vehiculo|moto)s?\b/.test(parte) && !/\b(?:de juguete|miniatura|repuestos?|accesorios?|maqueta)\b/.test(parte)) {
        return revision('¿Es un vehículo real o una miniatura? Para un vehículo real consultá con soporte.');
    }
    if (/\blamparas?\b/.test(parte) && !/\b(?:vidrio|cristal|fragil|plastico|metal)\b/.test(parte)) {
        return aclarar('¿La lámpara tiene partes de vidrio o necesita protección especial?', ['Con vidrio', 'Sin vidrio']);
    }
    if (/\b(?:comida|alimentos?|viandas?|pizza|catering|verduras?|frutas?|productos frescos|perecederos?)\b/.test(parte)
        && !/\b(?:(?:envasad|sec|balancead|refrigerad|congelad)[oa]s?|para (?:perro|gato|mascota)s?|ambiente)\b/.test(parte)) {
        return aclarar('¿Puede viajar a temperatura ambiente o necesita frío?', temperaturas);
    }
    if (frio.test(parte) && /\b(?:ambiente|sin frio)\b/.test(parte)) return revision('Las condiciones de temperatura se contradicen. Consultá con soporte.');
}

function desconocido(parte: string, descripcion: string): Decision {
    const contenedor = parte.match(envase)?.[1];
    const tokens = tokenizar(parte).filter(t => !ignorar.has(t) && !terminoRestringido(t) && !envase.test(t) && !cantidadDe(t));
    for (const token of tokens.slice(0, 4)) {
        const propuesta = sugerirPalabra(token);
        if (!propuesta) continue;
        const sugerencia = normalizar(descripcion).replace(new RegExp('\\b' + token + '\\b'), propuesta);
        return { estado: 'confirmacion', sugerencia, mensaje: '¿Quisiste decir «' + sugerencia + '»?', opciones: ['Sí, exactamente', 'No, es otra cosa', 'Corregir descripción'] };
    }
    if (contenedor?.startsWith('regalo')) return aclarar('¿Qué contiene el regalo? No hace falta que me digas para quién es.');
    if (contenedor) return aclarar('¿Qué contiene ' + (contenedor === 'caja' ? 'la caja' : 'el paquete o regalo') + '? Si está vacío, avisame.');
    return aclarar(generica);
}

function soloAtributos(objetos: Objeto[]) {
    return objetos.every(o => /^(?:fragil|frio|refrigerad[oa]s?|congelad[oa]s?|cadena de frio|fresc[oa]s?)$/.test(o.nombre));
}

function objetoDudoso(parte: string, descripcion: string) {
    const tokens = tokenizar(parte);
    for (const [i, token] of tokens.entries()) {
        if (buscarFamilia(tokens, i)) return;
        if (ignorar.has(token) || envase.test(token) || cantidadDe(token) !== undefined) continue;
        if (terminoRestringido(token) || /^(?:vacia|sin|no|mi|quiero|son|desde|unico|necesitaria|traer|tipo)$/.test(token)) return;
        if (['de', 'del', 'con', 'para'].includes(tokens[i + 1])) return desconocido(token, descripcion);
    }
}

function evaluarParte(parte: string, descripcion: string, objetos: Objeto[]): Decision | undefined {
    const especial = condiciones(parte);
    if (especial) return especial;
    if (/\b(?:desconocid[oa]s?|no se que|cosas? varias?|merca|varios|sin identificar)\b/.test(parte)) {
        return aclarar('Necesito identificar el contenido. ¿Qué productos específicos querés enviar?');
    }
    if (!objetos.length) return desconocido(parte, descripcion);
    if (soloAtributos(objetos)) return aclarar(generica);
    const pendiente = objetoDudoso(parte, descripcion);
    if (pendiente) return pendiente;
    if (/\b(?:jaula|pecera|acuario|transportadora)s?\b/.test(parte) && !/\bvaci[oa]s?\b/.test(parte)) {
        return aclarar('¿Está vacía o incluye algún contenido?', ['Vacía', 'Cambiar descripción']);
    }
    if (/\b(?:con|de) (?:un |una )?(?:cosa|algo|objeto|productos?)\b/.test(parte) && !/\bproductos? (?:de limpieza|envasados|frescos|refrigerados|congelados|perecederos)\b/.test(parte)) return aclarar(generica);
    const agregado = parte.split(/\bcon\b/).slice(1);
    for (const extra of agregado) {
        if (!identificar(extra).length && !/\b(?:forma de|tapa|ruedas|embalaje|proteccion)\b/.test(extra)) return desconocido(extra, descripcion);
    }
}

function decidir(descripcion: string, partes: string[], grupos: Objeto[][]): Decision {
    if (!partes.length || descripcion.length > 300) return aclarar('Describí la carga en hasta 300 caracteres.');
    const prohibida = cargaNoPermitida(descripcion);
    if (prohibida) return { estado: 'prohibido', mensaje: prohibida.mensaje };
    if (esTextoIlegible(descripcion) || /\b(?:algo|cosa|cosas|objetos?) de\b/.test(normalizar(descripcion))) return aclarar(generica);
    const dudas = partes.map((p, i) => evaluarParte(p, descripcion, grupos[i])).filter((d): d is Decision => !!d);
    if (dudas.length) return dudas.find(d => d.estado === 'revision') ?? dudas[0];
    const categorias = grupos.flat().map(o => o.ficha.categoria);
    const comida = (c: CategoriaCargaId) => c === 'alimentos' || c === 'refrigerado';
    if (categorias.some(comida) && (grupos.some(g => !g.some(o => comida(o.ficha.categoria))) || categorias.some(c => !comida(c) && c !== 'fragil'))) {
        return revision('Los alimentos deben viajar separados de otros productos. Dividí el envío o consultá con soporte.');
    }
    if (categorias.some(c => ['peligroso', 'medicinal'].includes(c))) return revision('El protocolo necesita revisión de soporte.');
    const especial = categorias.some(c => ['fragil', 'refrigerado', 'voluminoso'].includes(c));
    return { estado: especial ? 'restringido' : 'permitido', mensaje: '' };
}

function categoriaPrincipal(categorias: CategoriaCarga[], objetos: Objeto[]) {
    const obligatoria = categorias.find(c => c.capacidadRequerida);
    if (obligatoria) return obligatoria;
    const evidencias = (categoria: CategoriaCarga) => objetos.filter(o => o.ficha.categoria === categoria.id).length;
    const general = CATEGORIAS_CARGA.find(c => c.id === 'general')!;
    return categorias.reduce((mejor, c) => evidencias(c) > evidencias(mejor) ? c : mejor, categorias[0] ?? general);
}

function perfilDe(descripcion: string, objetos: Objeto[], decision: Decision): PerfilCarga {
    const presentes = new Set(objetos.map(o => o.ficha.categoria));
    const categorias = CATEGORIAS_CARGA.filter(c => presentes.has(c.id));
    const principal = categoriaPrincipal(categorias, objetos);
    const base = descripcion ? 40 : 20;
    const puntaje = objetos.length && decision.estado !== 'aclaracion' ? 92 : base;
    const nivel = puntaje >= 75 ? 'alta' : 'baja';
    return {
        descripcion: descripcion || 'Carga sin descripción',
        categoria: principal.id,
        etiqueta: principal.etiqueta,
        recargoPct: principal.recargoPct,
        requisitos: [...new Set(categorias.flatMap(c => c.requisitos))],
        capacidadRequerida: principal.capacidadRequerida,
        puntaje: decision.estado === 'confirmacion' ? 60 : puntaje,
        confianza: decision.estado === 'confirmacion' ? 'media' : nivel,
    };
}

export function analizarCarga(texto: string) {
    const descripcion = typeof texto === 'string' ? texto.trim() : '';
    const partes = descripcion.length <= 300 ? partesDeCarga(descripcion) : [];
    const grupos = partes.map(identificar);
    const objetos = grupos.flat();
    const decision = decidir(descripcion, partes, grupos);
    const perfil = perfilDe(descripcion, objetos, decision);
    const apta = decision.estado === 'permitido' || decision.estado === 'restringido';
    return { ...decision, apta, objetos, perfil, lenguaje: apta ? 95 : Math.min(60, perfil.puntaje) };
}

export function clasificarCarga(descripcion: string) {
    return analizarCarga(descripcion).perfil;
}
