// Validación de la tarjeta mientras se escribe (ticket US-03 del backlog de
// usabilidad). Aplica las mismas reglas que el servidor
// (backend/src/servicios/pagos/tarjeta.js) para avisar en el campo antes de
// mandar el pago. El servidor vuelve a validar: esto solo evita el viaje y le
// dice al usuario qué campo revisar. Ningún mensaje repite los dígitos.

export type MarcaTarjeta = 'visa' | 'mastercard' | 'amex';
export type CampoTarjeta = 'numero' | 'titular' | 'vencimiento' | 'cvv';
export type ErroresTarjeta = Partial<Record<CampoTarjeta, string>>;

export interface DatosTarjeta {
    numero: string;
    titular: string;
    vencimiento: string;
    cvv: string;
}

// Mastercard: 16 dígitos que empiezan entre 51 y 55 o entre 2221 y 2720.
function esMastercard(n: string): boolean {
    if (!/^\d{16}$/.test(n)) return false;
    const prefijo = Number(n.slice(0, 4));
    return (prefijo >= 5100 && prefijo <= 5599) || (prefijo >= 2221 && prefijo <= 2720);
}

const MARCAS: { marca: MarcaTarjeta; valida: (n: string) => boolean }[] = [
    { marca: 'visa', valida: (n) => /^4(\d{12}|\d{15})$/.test(n) },
    { marca: 'mastercard', valida: esMastercard },
    { marca: 'amex', valida: (n) => /^3[47]\d{13}$/.test(n) },
];

export const soloDigitos = (valor: string) => valor.replace(/\D/g, '');

/** Marca según los primeros dígitos, para mostrarla mientras se escribe. */
export function marcaPorPrefijo(numero: string): MarcaTarjeta | null {
    const n = soloDigitos(numero);
    if (n.startsWith('4')) return 'visa';
    if (/^(5[1-5]|2[2-7])/.test(n)) return 'mastercard';
    if (/^3[47]/.test(n)) return 'amex';
    return null;
}

/** Marca del número completo, con la misma regla que el servidor. */
export function detectarMarca(numero: string): MarcaTarjeta | null {
    const n = soloDigitos(numero);
    return MARCAS.find((m) => m.valida(n))?.marca ?? null;
}

/** Largo con el que el número queda completo: 15 en Amex, 16 en el resto. */
export const largoNumero = (marca: MarcaTarjeta | null) => (marca === 'amex' ? 15 : 16);
export const largoCvv = (marca: MarcaTarjeta | null) => (marca === 'amex' ? 4 : 3);

export function luhnValido(numero: string): boolean {
    const n = soloDigitos(numero);
    if (n.length < 13) return false;
    let suma = 0;
    let alternar = false;
    for (let i = n.length - 1; i >= 0; i--) {
        let d = Number(n[i]);
        if (alternar) {
            d *= 2;
            if (d > 9) d -= 9;
        }
        suma += d;
        alternar = !alternar;
    }
    return suma % 10 === 0;
}

/** Agrupa de a 4 dígitos y corta en el largo de la marca. */
export function formatearNumeroTarjeta(valor: string): string {
    const n = soloDigitos(valor);
    return n.slice(0, largoNumero(marcaPorPrefijo(n))).replace(/(.{4})/g, '$1 ').trim();
}

export function formatearVencimiento(valor: string): string {
    const d = soloDigitos(valor).slice(0, 4);
    return d.length <= 2 ? d : `${d.slice(0, 2)}/${d.slice(2)}`;
}

function errorNumero(numero: string, completo: boolean): string | undefined {
    const n = soloDigitos(numero);
    if (!n) return completo ? 'Ingresá el número de tarjeta.' : undefined;
    const marca = marcaPorPrefijo(n);
    if (!marca && (n.length >= 2 || completo)) return 'Aceptamos Visa, Mastercard y American Express. Revisá los primeros dígitos.';
    const esperado = largoNumero(marca);
    // Visa también emite números de 13 dígitos: se aceptan al pagar.
    const largoAceptable = n.length >= esperado || (completo && marca === 'visa' && n.length === 13);
    if (!largoAceptable) return completo ? 'Al número le faltan dígitos.' : undefined;
    if (!luhnValido(n) || !detectarMarca(n)) return 'El número no es válido. Revisá que no falte ni sobre ningún dígito.';
    return undefined;
}

function errorVencimiento(vencimiento: string, completo: boolean, ahora: Date): string | undefined {
    const d = soloDigitos(vencimiento);
    if (d.length >= 2) {
        const mes = Number(d.slice(0, 2));
        if (mes < 1 || mes > 12) return 'El mes tiene que ir de 01 a 12.';
    }
    if (d.length < 4) return completo ? 'Completá el vencimiento con el formato MM/AA.' : undefined;
    const mes = Number(d.slice(0, 2));
    const anio = 2000 + Number(d.slice(2, 4));
    const fin = new Date(anio, mes, 0, 23, 59, 59);
    return fin < ahora ? 'La tarjeta está vencida.' : undefined;
}

function errorCvv(cvv: string, numero: string, completo: boolean): string | undefined {
    const largo = largoCvv(marcaPorPrefijo(numero));
    const d = soloDigitos(cvv);
    if (d.length > largo) return `El código de seguridad tiene ${largo} dígitos.`;
    if (completo && d.length < largo) return `El código de seguridad tiene ${largo} dígitos${largo === 4 ? ', en el frente de la tarjeta' : ', al dorso'}.`;
    return undefined;
}

function errorTitular(titular: string, completo: boolean): string | undefined {
    if (!completo) return undefined;
    return titular.trim().length < 3 ? 'Ingresá el nombre como figura en la tarjeta.' : undefined;
}

/**
 * Errores por campo. Con `completo: false` (mientras se escribe) solo marca lo
 * que ya es seguro que está mal; con `completo: true` (al tocar Pagar) también
 * lo que falta.
 */
export function validarTarjeta(
    datos: DatosTarjeta,
    { completo = false, ahora = new Date() }: { completo?: boolean; ahora?: Date } = {},
): ErroresTarjeta {
    const errores: ErroresTarjeta = {
        numero: errorNumero(datos.numero, completo),
        titular: errorTitular(datos.titular, completo),
        vencimiento: errorVencimiento(datos.vencimiento, completo, ahora),
        cvv: errorCvv(datos.cvv, datos.numero, completo),
    };
    for (const campo of Object.keys(errores) as CampoTarjeta[]) {
        if (!errores[campo]) delete errores[campo];
    }
    return errores;
}

const NOMBRE_CAMPO: Record<CampoTarjeta, string> = {
    numero: 'el número',
    titular: 'el titular',
    vencimiento: 'el vencimiento',
    cvv: 'el código de seguridad',
};

/** "Revisá el número y el vencimiento." para el aviso general. */
export function resumenErrores(errores: ErroresTarjeta): string | null {
    const campos = (Object.keys(NOMBRE_CAMPO) as CampoTarjeta[]).filter((c) => errores[c]).map((c) => NOMBRE_CAMPO[c]);
    if (!campos.length) return null;
    const lista = campos.length === 1 ? campos[0] : `${campos.slice(0, -1).join(', ')} y ${campos[campos.length - 1]}`;
    return `Revisá ${lista}.`;
}
