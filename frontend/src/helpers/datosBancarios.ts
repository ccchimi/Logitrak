// Validación de CBU/CVU y CUIT/CUIL (la misma que hace el servidor en
// backend/src/servicios/pagos/datosBancarios.js), para avisar antes de enviar.

export const soloDigitos = (texto: string): string => String(texto ?? '').replace(/\D/g, '');

function digitoVerificador(digitos: string, pesos: number[]): number {
    const suma = pesos.reduce((s, p, i) => s + p * Number(digitos[i]), 0);
    return (10 - (suma % 10)) % 10;
}

export function cbuValido(texto: string): boolean {
    const d = soloDigitos(texto);
    if (d.length !== 22) return false;
    return (
        digitoVerificador(d.slice(0, 8), [7, 1, 3, 9, 7, 1, 3]) === Number(d[7]) &&
        digitoVerificador(d.slice(8), [3, 9, 7, 1, 3, 9, 7, 1, 3, 9, 7, 1, 3]) === Number(d[21])
    );
}

export function cuitValido(texto: string): boolean {
    const d = soloDigitos(texto);
    if (d.length !== 11) return false;
    const pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
    const suma = pesos.reduce((s, p, i) => s + p * Number(d[i]), 0);
    let verificador = 11 - (suma % 11);
    if (verificador === 11) verificador = 0;
    return verificador !== 10 && verificador === Number(d[10]);
}

/** "20-12345678-6" */
export function formatearCuit(texto: string): string {
    const d = soloDigitos(texto);
    return d.length === 11 ? `${d.slice(0, 2)}-${d.slice(2, 10)}-${d.slice(10)}` : texto;
}
