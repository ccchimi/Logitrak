export function pagoChoferDe(tarifa) {
    const valor = Number(tarifa);
    const base = Number.isFinite(valor) ? valor : 0;
    return Math.round((base * 0.78) / 50) * 50;
}
