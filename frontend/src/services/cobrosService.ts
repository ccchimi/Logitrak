import { llamarApi } from './api';

export interface CuentaCobro {
    titular: string;
    cuit: string;
    cbuCvu: string;
    tipo: 'CBU' | 'CVU';
    actualizadaEn?: string;
}

export type EstadoLiquidacion = 'pendiente' | 'en_proceso' | 'pagada' | 'fallida' | 'anulada';

export interface Liquidacion {
    codigo: string;
    envioCodigo: string | null;
    tarifa: number;
    monto: number;
    comision: number;
    estado: EstadoLiquidacion;
    disponibleEn: string;
    pagadoEn: string | null;
    referencia: string | null;
    cuenta: string | null;
    error: string | null;
    motivoAnulacion?: string | null;
    anuladaEn?: string | null;
    creadoEn: string;
}

export interface LiquidacionAdmin extends Liquidacion {
    choferCodigo: string;
    choferNombre: string;
    cuentaCobro: CuentaCobro | null;
    disponible: boolean;
}

type Resultado<T> = ({ exito: true } & T) | { exito: false; error: string };

export async function obtenerCuentaCobro(): Promise<Resultado<{ cuenta: CuentaCobro | null }>> {
    const r = await llamarApi<{ exito: true; cuenta: CuentaCobro | null }>('/api/cobros/cuenta', { conAuth: true });
    return r.exito ? { exito: true, cuenta: r.cuenta } : { exito: false, error: r.error };
}

export async function guardarCuentaCobro(datos: { titular: string; cuit: string; cbuCvu: string }): Promise<Resultado<{ cuenta: CuentaCobro }>> {
    const r = await llamarApi<{ exito: true; cuenta: CuentaCobro }>('/api/cobros/cuenta', {
        metodo: 'PUT',
        conAuth: true,
        cuerpo: datos,
    });
    return r.exito ? { exito: true, cuenta: r.cuenta } : { exito: false, error: r.error || 'No pudimos guardar la cuenta.' };
}

export async function misLiquidaciones(): Promise<
    Resultado<{ liquidaciones: Liquidacion[]; totales: { porCobrar: number; cobrado: number }; esperaHoras: number }>
> {
    const r = await llamarApi<{
        exito: true;
        liquidaciones: Liquidacion[];
        totales: { porCobrar: number; cobrado: number };
        esperaHoras: number;
    }>('/api/cobros/liquidaciones', { conAuth: true });
    return r.exito
        ? { exito: true, liquidaciones: r.liquidaciones, totales: r.totales, esperaHoras: r.esperaHoras }
        : { exito: false, error: r.error };
}

export async function liquidacionesPorPagar(): Promise<{ proveedor: string; liquidaciones: LiquidacionAdmin[] } | null> {
    const r = await llamarApi<{ exito: true; proveedor: string; liquidaciones: LiquidacionAdmin[] }>(
        '/api/cobros/admin/liquidaciones',
        { conAuth: true }
    );
    return r.exito ? { proveedor: r.proveedor, liquidaciones: r.liquidaciones } : null;
}

export async function marcarLiquidacionPagada(codigo: string, referencia: string): Promise<Resultado<object>> {
    const r = await llamarApi(`/api/cobros/admin/liquidaciones/${encodeURIComponent(codigo)}/pagada`, {
        metodo: 'POST',
        conAuth: true,
        cuerpo: { referencia },
    });
    return r.exito ? { exito: true } : { exito: false, error: (r as { error: string }).error };
}

export async function anularLiquidacion(codigo: string, motivo: string): Promise<Resultado<object>> {
    const r = await llamarApi(`/api/cobros/admin/liquidaciones/${encodeURIComponent(codigo)}/anular`, {
        metodo: 'POST',
        conAuth: true,
        cuerpo: { motivo },
    });
    return r.exito ? { exito: true } : { exito: false, error: (r as { error: string }).error };
}
