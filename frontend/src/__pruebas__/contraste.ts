// Auditoría de contraste (ticket US-04): recorre una pantalla ya renderizada
// con Testing Library y, para cada texto visible, compara su color con el fondo
// real que tiene detrás (las capas de fondo de sus contenedores, compuestas con
// su transparencia). Usa la fórmula de WCAG 2.x.
import { StyleSheet } from 'react-native';

export type Rgba = [number, number, number, number];

const NOMBRADOS: Record<string, Rgba> = {
    white: [255, 255, 255, 1],
    black: [0, 0, 0, 1],
    transparent: [0, 0, 0, 0],
};

export function parsearColor(valor: unknown): Rgba | null {
    if (typeof valor !== 'string') return null;
    const c = valor.trim().toLowerCase().replace(/\s/g, '');
    if (NOMBRADOS[c]) return NOMBRADOS[c];
    const rgba = c.match(/^rgba?\((\d+),(\d+),(\d+)(?:,([\d.]+))?\)$/);
    if (rgba) return [Number(rgba[1]), Number(rgba[2]), Number(rgba[3]), Number(rgba[4] ?? 1)];
    const hex = c.match(/^#([\da-f]{3,8})$/);
    if (!hex) return null;
    let h = hex[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((x) => x + x).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
}

/** Pone `arriba` (con su alfa) sobre `abajo`, que es opaco. */
export function componer(arriba: Rgba, abajo: Rgba): Rgba {
    const a = arriba[3];
    return [0, 1, 2].map((i) => arriba[i] * a + abajo[i] * (1 - a)).concat(1) as Rgba;
}

function luminancia([r, g, b]: Rgba): number {
    const canal = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

export function contraste(texto: Rgba, fondo: Rgba): number {
    const opacoTexto = texto[3] < 1 ? componer(texto, fondo) : texto;
    const [l1, l2] = [luminancia(opacoTexto), luminancia(fondo)].sort((a, b) => b - a);
    return (l1 + 0.05) / (l2 + 0.05);
}

type Nodo = {
    type: unknown;
    props: Record<string, unknown>;
    parent: Nodo | null;
    children: (Nodo | string)[];
};

const estiloPlano = (n: Nodo) => (StyleSheet.flatten(n.props.style as never) ?? {}) as Record<string, unknown>;

function colorDeTexto(n: Nodo): Rgba | null {
    for (let actual: Nodo | null = n; actual; actual = actual.parent) {
        if (actual.type !== 'Text' && actual !== n) break;
        const color = parsearColor(estiloPlano(actual).color);
        if (color) return color;
    }
    return null;
}

/** Fondo efectivo: compone de afuera hacia adentro las capas de fondo de los contenedores. */
function fondoDe(n: Nodo, base: Rgba): Rgba {
    const capas: Rgba[] = [];
    for (let actual: Nodo | null = n; actual; actual = actual.parent) {
        const fondo = parsearColor(estiloPlano(actual).backgroundColor);
        if (fondo && fondo[3] > 0) {
            capas.push(fondo);
            if (fondo[3] === 1) break;
        }
    }
    return capas.reverse().reduce((abajo, capa) => componer(capa, abajo), base);
}

function textoDe(n: Nodo): string {
    return n.children.map((c) => (typeof c === 'string' ? c : textoDe(c))).join('');
}

function deshabilitado(n: Nodo): boolean {
    for (let actual: Nodo | null = n; actual; actual = actual.parent) {
        const estado = actual.props.accessibilityState as { disabled?: boolean } | undefined;
        if (estado?.disabled || actual.props['aria-disabled'] === true) return true;
    }
    return false;
}

export type FallaAmpliacion = { texto: string; motivo: string };

/**
 * Lista los textos que no podrían crecer al 200 % (ticket US-04): los que
 * tienen bloqueado el escalado de fuente (`allowFontScaling={false}` o un
 * `maxFontSizeMultiplier` menor que 2), los cortados en una cantidad de
 * líneas, y los que están dentro de un contenedor con alto o ancho fijo (o con
 * alto máximo), que al agrandarse la letra los recortaría. Los íconos quedan
 * afuera. No mide el diseño real en pantalla: marca lo que en el código impide
 * crecer.
 */
export function auditarAmpliacion(raiz: Nodo): FallaAmpliacion[] {
    const fallas: FallaAmpliacion[] = [];
    const revisar = (n: Nodo, texto: string) => {
        // Los íconos son glifos del área privada de Unicode: tienen su propio tamaño.
        if (!texto.trim() || /^[\uE000-\uF8FF\s]+$/.test(texto)) return;
        const p = n.props;
        if (p.allowFontScaling === false) return void fallas.push({ texto, motivo: 'allowFontScaling={false}' });
        if (typeof p.maxFontSizeMultiplier === 'number' && p.maxFontSizeMultiplier > 0 && p.maxFontSizeMultiplier < 2) {
            return void fallas.push({ texto, motivo: `maxFontSizeMultiplier=${p.maxFontSizeMultiplier}` });
        }
        if (typeof p.numberOfLines === 'number' && p.numberOfLines > 0) {
            return void fallas.push({ texto, motivo: `numberOfLines=${p.numberOfLines}` });
        }
        for (let actual: Nodo | null = n; actual; actual = actual.parent) {
            const e = estiloPlano(actual);
            // Un ancho máximo no recorta: el texto pasa a la línea siguiente.
            const fijo = ['height', 'maxHeight', 'width'].find((k) => typeof e[k] === 'number');
            if (fijo) return void fallas.push({ texto, motivo: `${fijo}: ${String(e[fijo])} en un contenedor` });
            if (actual.props.accessibilityRole === 'button' || actual.type === 'RCTScrollView') break;
        }
    };
    const visitar = (n: Nodo) => {
        if (n.type === 'Text' && n.parent?.type !== 'Text') revisar(n, textoDe(n).trim().slice(0, 60));
        if (n.type === 'TextInput') revisar(n, String(n.props.value || n.props.placeholder || ''));
        for (const hijo of n.children) if (typeof hijo !== 'string') visitar(hijo);
    };
    visitar(raiz);
    return fallas;
}

export type FallaContraste = { texto: string; color: string; fondo: string; contraste: number };

const aTexto = (c: Rgba) => `rgb(${c.slice(0, 3).map(Math.round).join(',')})`;

/**
 * Lista los textos con contraste menor que `minimo`. Los controles
 * deshabilitados quedan afuera, como permite WCAG (1.4.3, componentes inactivos).
 * También mide el placeholder de los campos de texto.
 */
export function auditarContraste(raiz: Nodo, fondoBase: string, minimo = 4.5): FallaContraste[] {
    const base = parsearColor(fondoBase) ?? [0, 0, 0, 1];
    const fallas: FallaContraste[] = [];
    const revisar = (texto: string, color: Rgba | null, nodo: Nodo) => {
        if (!texto.trim() || !color || deshabilitado(nodo)) return;
        const fondo = fondoDe(nodo, base);
        const valor = contraste(color, fondo);
        if (valor < minimo) {
            fallas.push({ texto: texto.trim().slice(0, 60), color: aTexto(componer(color, fondo)), fondo: aTexto(fondo), contraste: Math.round(valor * 100) / 100 });
        }
    };
    const visitar = (n: Nodo) => {
        if (n.type === 'Text' && n.parent?.type !== 'Text') revisar(textoDe(n), colorDeTexto(n), n);
        if (n.type === 'TextInput') {
            revisar(String(n.props.value ?? ''), parsearColor(estiloPlano(n).color), n);
            if (!n.props.value) revisar(String(n.props.placeholder ?? ''), parsearColor(n.props.placeholderTextColor), n);
        }
        for (const hijo of n.children) if (typeof hijo !== 'string') visitar(hijo);
    };
    visitar(raiz);
    return fallas;
}
