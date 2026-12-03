// Validación de los datos bancarios del chofer (Argentina).

const soloDigitos = (texto) => String(texto ?? '').replace(/\D/g, '');

function digitoVerificador(digitos, pesos) {
    const suma = pesos.reduce((s, p, i) => s + p * Number(digitos[i]), 0);
    return (10 - (suma % 10)) % 10;
}

// CBU y CVU tienen 22 dígitos en dos bloques, cada uno con su dígito
// verificador: 8 (entidad y sucursal) y 14 (cuenta).
export function cbuValido(texto) {
    const d = soloDigitos(texto);
    if (d.length !== 22) return false;
    const bloque1 = d.slice(0, 8);
    const bloque2 = d.slice(8);
    return (
        digitoVerificador(bloque1, [7, 1, 3, 9, 7, 1, 3]) === Number(bloque1[7]) &&
        digitoVerificador(bloque2, [3, 9, 7, 1, 3, 9, 7, 1, 3, 9, 7, 1, 3]) === Number(bloque2[13])
    );
}

// Un CVU es una cuenta de una billetera virtual: empieza con 000.
export const esCvu = (texto) => soloDigitos(texto).startsWith('000');

// CUIT/CUIL: 11 dígitos con verificador módulo 11.
export function cuitValido(texto) {
    const d = soloDigitos(texto);
    if (d.length !== 11) return false;
    const pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
    const suma = pesos.reduce((s, p, i) => s + p * Number(d[i]), 0);
    let verificador = 11 - (suma % 11);
    if (verificador === 11) verificador = 0;
    if (verificador === 10) return false;
    return verificador === Number(d[10]);
}

export const normalizarDigitos = soloDigitos;

// Para mostrar la cuenta sin exponerla entera: "…4567".
export const ultimos = (texto, n = 4) => `…${soloDigitos(texto).slice(-n)}`;
