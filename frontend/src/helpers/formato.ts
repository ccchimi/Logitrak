export function formatearARS(monto: number | null | undefined): string {
    if (typeof monto !== 'number' || !Number.isFinite(monto)) return '—';
    return `$${Math.round(monto).toLocaleString('es-AR')}`;
}

export function importeExacto(valor: number): string {
    if (!Number.isFinite(valor)) return '—';
    return '$' + valor.toLocaleString('es-AR', {
        minimumFractionDigits: Number.isInteger(valor) ? 0 : 2, maximumFractionDigits: 2,
    });
}
