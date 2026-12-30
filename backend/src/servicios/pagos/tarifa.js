export function pagoChoferDe(tarifa, porcentaje) {
    const valor = Number(tarifa);
    const base = Number.isFinite(valor) ? valor : 0;
    const puntos = Math.round(Number(porcentaje ?? 78) * 100);
    return Math.round((base * puntos) / 500000) * 50;
}
