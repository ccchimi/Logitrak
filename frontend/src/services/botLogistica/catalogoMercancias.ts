import { CATEGORIAS_CARGA } from './conocimiento';
import { levenshtein } from './nlp';
import type { CategoriaCargaId } from './types';

export interface Familia {
    nombre: string;
    categoria: CategoriaCargaId;
    kg?: readonly [number, number];
    ladoCm?: number;
}

const indice = new Map<string, Familia>();
const candidatos = new Map<number, Set<string>>();

export function indexarVariantes(palabra: string) {
    if (palabra.length < 5 || palabra.length > 24 || palabra.includes(' ')) return;
    const grupo = candidatos.get(palabra.length) ?? new Set<string>();
    grupo.add(palabra);
    candidatos.set(palabra.length, grupo);
}

export function variantes(palabra: string) {
    if (palabra.includes(' ')) return [palabra];
    if (palabra.endsWith('z')) return [palabra, palabra.slice(0, -1) + 'ces'];
    const plural = palabra + (/[aeiou]$/.test(palabra) ? 's' : 'es');
    return [palabra, plural];
}

function familia(categoria: CategoriaCargaId, lista: string, kg?: Familia['kg'], ladoCm?: number) {
    const palabras = lista.split('|');
    for (const palabra of palabras) {
        const ficha = { nombre: kg ? palabras[0] : palabra, categoria, kg, ladoCm };
        indexarVariantes(palabra);
        for (const variante of variantes(palabra)) indice.set(variante, ficha);
    }
}

for (const { id, indicadores } of CATEGORIAS_CARGA) {
    for (const indicador of indicadores) familia(id, indicador);
}

familia('documentos', 'documento|documentacion|papel|cuaderno|papeleria|libro|revista|apunte|certificado|fotocopia|manual');
familia('documentos', 'sobre|sobrecito', [0.01, 20]);
familia('electronica', 'celular|celu|celus|telefono|telefonito|smartphone|iphone|movil');
familia('electronica', 'computadora|computador|compu|ordenador|pc|cpu|torre');
familia('electronica', 'notebook|laptop|netbook|macbook', [0.2, 30], 15);
familia('electronica', 'televisor|tele|tv|smart tv|smarttv|televisores', [0.3, 180]);
familia('electronica', 'monitor|pantalla|display');
familia('electronica', 'periferico|teclado|mouse|raton optico|cargador|cable|auricular|router|modem|disco rigido|placa|componente electronico|componentes electronicos|accesorios tecnologicos|pendrive|joystick|playstation|xbox|drone');
familia('voluminoso', 'heladera|heladerita|refrigerador|nevera', [12, 500], 40);
familia('voluminoso', 'lavarropas|lavarropa|lavadora|secarropa|secarropas|lavavajillas', [8, 350], 35);
familia('voluminoso', 'aire acondicionado|aires acondicionados|split|electrodomestico');
familia('general', 'microondas|tostadora|ventilador|cafetera|aspiradora|pava|licuadora|plancha|batidora');
familia('voluminoso', 'sillon|silloncito|sofa', [3, 600], 45);
familia('voluminoso', 'colchon|sommier|somier', [1, 300], 60);
familia('voluminoso', 'mueble|cama|cuna|placar|placard|placares|placards|estanteria|biblioteca|armario|comoda|rack|mesa|mesita|escritorio');
familia('general', 'silla|banqueta|sillita|cochecito|carrito');
familia('indumentaria', 'ropa|prenda|remera|camiseta|camisa|campera|pantalon|jean|vestido|buzo|uniforme|zapatilla|zapa|zapato|bota|bolso|cartera|valija|mochila|sabana|manta|toalla|media|bandera|billetera|accesorio');
familia('alimentos', 'cafe|te en hebras|yerba|arroz|fideo|harina|azucar|galletita|pan|bebida|gaseosa|jugo|conserva|snack|alimentos secos|productos envasados|chocolate|vino');
familia('refrigerado', 'refrigerada|congelada|perecedera|fresca|en frio|cadena de frio');
familia('refrigerado', 'pescado|helado|carne|yogur|queso|lacteo|pollo congelado|productos frescos|productos perecederos|productos refrigerados|productos congelados');
familia('general', 'herramienta|taladro|martillo|destornillador|tornillo|materiales de construccion|cemento|madera|tabla|ladrillo|sanitario|repuesto|autoparte|maquinaria|maquina|equipamiento industrial|insumos de oficina|articulos de oficina|utiles|lapiz|birome|resma');
familia('fragil', 'vajilla|copa|vaso|taza|plato|ceramico|lampara|obra de arte|obras de arte|instrumento musical|instrumentos musicales|guitarra|violin|piano|florero|adorno|decoracion|pecera|acuario');
familia('voluminoso', 'bicicleta|bici|bicis|bici de carrera', [1, 120], 40);
familia('general', 'monopatin|cubierta|neumatico|rueda|casco|pelota|raqueta|equipamiento deportivo|articulos deportivos|pesas|patin|patineta');
familia('general', 'balanceado|cucha|correa|comedero|rascador|jaula|transportadora|alimento balanceado|alimentos balanceados|alimento para mascotas');
familia('general', 'pistola de agua|vehiculos de juguete|automovil de juguete|moto de juguete|autito|cajon vacio|juguetito|juguetes de madera|munequita');
familia('general', 'juguete|peluchito|peluche|muneco|muneca|figura|foto|fotografia|dibujo|estatua|escultura|miniatura|maqueta|coleccionable|rompecabezas|juego|cartas');
familia('general', 'cosmetico|cosmetica|maquillaje|higiene personal|jabon|panal|shampoo|toallita|detergente|productos de limpieza|escoba|trapo|jardineria|maceta|pala|regadera|manguera|semilla|planta|caja vacia|cajas vacias|cajita vacia|caja para juguetes|pallet vacio');
familia('refrigerado', 'comida congelada|alimentos congelados|alimentos refrigerados|comida refrigerada');
familia('general', 'jaulas vacias|transportadoras vacias|paquete vacio|cajas para juguetes|paquetes vacios');
familia('general', 'heladera portatil|conservadora|heladerita portatil|lampara sin vidrio|lampara de plastico|cama para perro|cama para gato|cama para mascotas|auto de juguete|vehiculo de juguete');

export function buscarFamilia(tokens: string[], posicion: number) {
    for (let largo = Math.min(3, tokens.length - posicion); largo > 0; largo--) {
        const nombre = tokens.slice(posicion, posicion + largo).join(' ');
        const ficha = indice.get(nombre);
        if (ficha) return { ficha, largo, nombre };
    }
    return null;
}

function comienzoSimilar(otra: string, token: string) {
    return otra[0] === token[0] || otra.slice(1) === token;
}

const frecuentes = new Map([['valena', 'ballena'], ['lavarrropas', 'lavarropas'], ['microndas', 'microondas']]);

export function sugerirPalabra(token: string) {
    if (token.length < 5 || token.length > 24 || indice.has(token)) return;
    if (frecuentes.has(token)) return frecuentes.get(token);
    const opciones = new Set<string>();
    for (let n = token.length - 1; n <= token.length + 1; n++) {
        for (const otra of candidatos.get(n) ?? []) {
            if (!comienzoSimilar(otra, token)) continue;
            if (levenshtein(token, otra) === 1) opciones.add(otra);
        }
    }
    for (let i = 1; i < token.length; i++) {
        const permutada = token.slice(0, i - 1) + token[i] + token[i - 1] + token.slice(i + 1);
        if (candidatos.get(token.length)?.has(permutada)) opciones.add(permutada);
    }
    if (opciones.size === 1) return [...opciones][0];
}
