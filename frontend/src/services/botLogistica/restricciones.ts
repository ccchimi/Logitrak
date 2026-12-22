import { indexarVariantes, variantes } from './catalogoMercancias';
import { normalizar, tokenizar } from './nlp';

// Lo que Logitrak no transporta (términos y condiciones, sección 8). Boxy lo
// rechaza antes de cotizar y explica por qué, en lugar de tratarlo como carga
// general. Las palabras se buscan enteras y con excepciones para no frenar
// cosas válidas como "comida para perro" o "documentos personales".
const mensajes = {
    personas: 'En Logitrak transportamos objetos y mercadería, no personas. ¿Qué producto querés enviar?',
    animales: 'No transportamos animales vivos. Si es un juguete o un accesorio, contame cuál.',
    armas: 'No transportamos armas, municiones, explosivos ni pirotecnia. ¿Querés cambiar la carga?',
    drogas: 'No transportamos drogas ni sustancias prohibidas. ¿Qué otro producto querés enviar?',
    dinero: 'No transportamos efectivo, títulos ni joyas. ¿Qué otro objeto querés enviar?',
    peligro: 'Los términos excluyen materiales inflamables, tóxicos o peligrosos. Cambiá la descripción para continuar.',
    ilegal: 'No podemos transportar mercadería robada, ilegal o de contrabando.',
};
export type MotivoNoPermitido = keyof typeof mensajes;
const gentilicios = new Set<string>();
const motivos = new Map<string, MotivoNoPermitido>();

function registrar(motivo: MotivoNoPermitido, lista: string, gentilicio = false) {
    for (const base of lista.split(' ')) {
        for (const palabra of base.endsWith('@') ? [base.slice(0, -1) + 'o', base.slice(0, -1) + 'a'] : [base]) {
            indexarVariantes(palabra);
            for (const forma of variantes(palabra)) {
                motivos.set(forma, motivo);
                if (gentilicio) gentilicios.add(forma);
            }
        }
    }
}

registrar('personas', 'persona pasajer@ gente acompanante hombre mujer senor senora adult@ bebe nin@ nene nena chic@ pib@ muchach@ adolescente chabon flac@ menor familiar familia pareja amig@ hij@ herman@ prim@ sobrin@ ti@ madre padre mama papa abuel@ niet@ novi@ espos@ marid@ vecin@ suegr@ colega companer@');
registrar('personas', 'medic@ doctor doctora enfermer@ profesor profesora docente maestr@ abogad@ actor actriz policia plomero electricista mecanic@ chofer chofera conductor conductora trabajador trabajadora emplead@ jugador jugadora escritora escritor cociner@ ingenier@ tecnico pasajera');
registrar('personas', 'peruan@ argentin@ brasilen@ brasiler@ frances francesa chilen@ bolivian@ paraguay@ uruguay@ colombian@ venezolan@ ecuatorian@ mexican@ espanol espanola american@ estadounidense canadiense cuban@ dominican@ italian@ aleman alemana ingles inglesa japones japonesa chin@ corean@ rus@ portugues portuguesa australian@ african@ indi@ porten@ cordobes cordobesa', true);
registrar('animales', 'animal mascota bicho cria perro perra perrito perrita perrazo cachorro cachorra caniche firulais gato gata gatito gatita michi michis conejo conejito cobayo hamster huron raton rata chinchilla tortuga pez peces pececito loro lorito pajaro pajarito ave canario cotorra paloma gallina gallo pollito pato ganso aguila buho pinguino');
registrar('animales', 'ballena ballenita delfin tiburon orca foca pulpo medusa caballito caballo yegua potrillo pony vaca toro ternero oveja cabra cerdo chancho burro llama alpaca elefante leon leona tigre jaguar puma oso mono gorila jirafa cebra zorro lobo carpincho ciervo rinoceronte canguro');
registrar('animales', 'reptil cocodrilo yacare serpiente vibora cobra boa iguana lagarto lagartija camaleon rana sapo anfibio insecto arana tarantula alacran mariposa abeja hormiga grillo');
registrar('armas', 'arma pistola revolver fusil rifle escopeta metralleta municion bala cartucho explosivo dinamita polvora granada pirotecnia cohete petardo');
registrar('drogas', 'droga marihuana cannabis porro cocaina estupefaciente faso heroina narcotico');
registrar('dinero', 'dinero efectivo billete dolar titulo joya alhaja');
registrar('peligro', 'inflamable combustible nafta gasolina gasoil garrafa explosiva toxic@ peligros@ corrosiv@ radiactiv@ venen@ venenos@ acido');
registrar('ilegal', 'robado robada contrabando ilegal prohibid@');

export function partesDeCarga(descripcion: string) {
    return normalizar(descripcion)
        .replace(/(\d),(\d)/g, '$1.$2')
        .replace(/([a-z])\./g, '$1,')
        .split(/[,;+/&\n]|\b(?:y|e|mas|junto a|ademas de|pero|sino|tambien)\b/)
        .map((parte) => parte.trim())
        .filter(Boolean)
        .filter((parte) => !/^no (?:quiero |necesito )?(?:enviar|mandar|llevar|envio|mando) (?:un |una |mi )?\w+$/.test(parte));
}

const destinatario = /\bpara (?:mi |mis |su |sus |el |la |un |una |los |las )?$/;
const representacion = /\b(?:figura|muneco|peluche|juguete|foto|fotografia|estatua|dibujo|imagen|escultura|maqueta|miniatura)s? (?:de |del |con forma de )(?:un |una |mi |la |el )?$/;
const nacionalidad = /\b(?:cafe|camiseta|bandera|libro|yerba|escritor|jugador|remera|vino|producto|uniforme|marca)s? $/;

function esReferencia(motivo: MotivoNoPermitido, antes: string, despues: string) {
    if (motivo === 'personas') {
        return destinatario.test(antes) || representacion.test(antes)
            || /\bde (?:mi |mis |su )$/.test(antes) || /\blibro de (?:un |una )$/.test(antes)
            || /\b(?:ropa|uniforme|juguetes?|cochecito|carrito|silla|cuna|libros?|utiles|panales|camiseta|documentos) de $/.test(antes);
    }
    if (motivo !== 'animales' && motivo !== 'armas') return false;
    if (representacion.test(antes) || /^(?:de (?:juguete|peluche)|en miniatura)\b/.test(despues)) return true;
    if (motivo === 'armas') return /^de (?:agua|airsoft de juguete)\b/.test(despues);
    return (destinatario.test(antes) || antes.endsWith('marca ')
        || /\b(?:comida|alimento|balanceado|cucha|cama|juguete|correa|arena|accesorio|jaula vacia|pecera vacia)s? de $/.test(antes));
}

function detectar(parte: string): MotivoNoPermitido | undefined {
    if (/\b(?:llevarme|llevame|llevarnos|trasladarme|trasladarnos|viajar|me (?:llevas|llevan|lleva|lleven|trasladen))\b/.test(parte)) return 'personas';
    if (/\bfuegos? artificiales?\b/.test(parte)) return 'armas';
    if (/\b(?:titulos? valores?|valores? negociables?|plata en efectivo)\b/.test(parte)) return 'dinero';
    const tokens = tokenizar(parte);
    for (const [i, token] of tokens.entries()) {
        const motivo = motivos.get(token);
        if (!motivo) continue;
        const antes = tokens.slice(0, i).join(' ') + ' ';
        const despues = tokens.slice(i + 1).join(' ');
        if (gentilicios.has(token) && nacionalidad.test(antes)) continue;
        if (token === 'chicos' && antes.endsWith('paquetes ')) continue;
        if (!esReferencia(motivo, antes, despues)) return motivo;
    }
}

export function terminoRestringido(token: string) {
    return motivos.has(token);
}

export function cargaNoPermitida(descripcion: string) {
    for (const parte of partesDeCarga(descripcion)) {
        const motivo = detectar(parte);
        if (motivo) return { motivo, mensaje: mensajes[motivo] };
    }
    return null;
}
