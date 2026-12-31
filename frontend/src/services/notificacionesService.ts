import { llamarApi } from './api';

export interface Notificacion {
    id: number;
    tipo: string;
    titulo: string;
    cuerpo: string;
    datos: { envioCodigo?: string; pagoCodigo?: string; cuponCodigo?: string } | null;
    creadaEn: string;
    leidaEn: string | null;
}

export async function listarNotificaciones(): Promise<{ notificaciones: Notificacion[]; noLeidas: number } | null> {
    const r = await llamarApi<{ exito: true; notificaciones: Notificacion[]; noLeidas: number }>(
        '/api/notificaciones?limite=100',
        { conAuth: true }
    );
    if (r.exito) publicarCantidad(r.noLeidas);
    return r.exito ? { notificaciones: r.notificaciones, noLeidas: r.noLeidas } : null;
}

export async function contarNoLeidas(): Promise<number | null> {
    const r = await llamarApi<{ exito: true; noLeidas: number }>('/api/notificaciones?soloNoLeidas=true&limite=1', {
        conAuth: true,
    });
    return r.exito ? r.noLeidas : null;
}

export async function marcarLeidas(ids?: number[]): Promise<boolean> {
    const r = await llamarApi<{ exito: true }>('/api/notificaciones/leidas', {
        metodo: 'POST',
        cuerpo: ids ? { ids } : {},
        conAuth: true,
    });
    if (r.exito) {
        publicarCantidad(ids ? Math.max(0, cantidadActual - ids.length) : 0);
        void (consultaEnCurso ?? Promise.resolve()).then(avisarCambio);
    }
    return r.exito;
}

type Oyente = (cantidad: number) => void;
const oyentes = new Set<Oyente>();
const CADA_MS = 60000;
let cantidadActual = 0;
let intervalo: ReturnType<typeof setInterval> | null = null;
let consultaEnCurso: Promise<void> | null = null;

let version = 0;
function publicarCantidad(n: number) {
    version++;
    cantidadActual = n;
    for (const fn of oyentes) fn(n);
}

export function avisarCambio(): Promise<void> {
    if (consultaEnCurso) return consultaEnCurso;
    const inicio = version;
    consultaEnCurso = contarNoLeidas()
        .then((n) => {
            if (n !== null && inicio === version) publicarCantidad(n);
        })
        .finally(() => {
            consultaEnCurso = null;
        });
    return consultaEnCurso;
}

export function suscribirNoLeidas(fn: Oyente): () => void {
    oyentes.add(fn);
    fn(cantidadActual);
    if (!intervalo) {
        intervalo = setInterval(() => void avisarCambio(), CADA_MS);
        void avisarCambio();
    }
    return () => {
        oyentes.delete(fn);
        if (oyentes.size === 0 && intervalo) {
            clearInterval(intervalo);
            intervalo = null;
        }
    };
}

export function destinoDeNotificacion(
    datos: { tipo?: string; envioCodigo?: string; cuponCodigo?: string } | null | undefined,
    rol: string | undefined
): { ruta: string; params?: Record<string, unknown> } {
    if (datos?.tipo === 'chofer.documento_por_vencer') {
        return { ruta: rol === 'chofer' ? 'Documentacion' : 'Notificaciones' };
    }
    if (datos?.tipo === 'cupon.por_vencer' || datos?.tipo === 'cupon.acreditado') {
        return datos.cuponCodigo ? { ruta: 'Cuponera', params: { cuponCodigo: datos.cuponCodigo } } : { ruta: 'Cuponera' };
    }
    if (datos?.tipo === 'envio.mensaje' && datos.envioCodigo) return { ruta: 'ChatEnvio', params: { codigo: datos.envioCodigo } };
    if (datos?.tipo === 'oferta.disponible' || (rol === 'chofer' && !datos?.envioCodigo)) return { ruta: 'Chofer' };
    if (datos?.tipo === 'envio.eliminado_sin_pago') return { ruta: 'Notificaciones' };
    if (datos?.envioCodigo) return { ruta: 'DetalleEnvio', params: { codigo: datos.envioCodigo } };
    return { ruta: 'Notificaciones' };
}
