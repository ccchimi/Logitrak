import { llamarApi } from './api';

export function indicarDisponibilidad(disponible: boolean) {
    return llamarApi<{ exito: true }>('/api/asignaciones/disponibilidad', {
        metodo: 'POST', conAuth: true, cuerpo: { disponible },
    });
}

export type EstadoAsignacion = 'ofrecida' | 'aceptada' | 'rechazada' | 'expirada' | 'completada';
export type PrioridadOferta = 'alta' | 'media' | 'baja';

export interface OfertaEnvio {
    envioCodigo: string;
    origen: string;
    destino: string;
    distanciaKm: number | null;
    descripcionCarga: string | null;
    categoriaCarga: string | null;
    pesoKg: number | null;
    bultos: number | null;
    vehiculoRequerido: string | null;
    tarifa: number | null;
    pagoChofer: number | null;
    prioridad: PrioridadOferta;
    slaMin: number | null;
    slaVenceEn: string | null;
    creadoEn: string | null;
}

export interface AsignacionRegistro {
    id: number;
    codigo: string;
    envioCodigo: string | null;
    origen: string;
    destino: string;
    distanciaKm: number | null;
    descripcionCarga: string | null;
    categoriaEtiqueta: string | null;
    pesoKg: number | null;
    bultos: number | null;
    vehiculoRequerido: string | null;
    tarifa: number | null;
    pagoChofer: number | null;
    prioridad: string | null;
    estado: EstadoAsignacion;
    generadaEn: string | null;
    respondidaEn: string | null;
}

export interface OfertasDisponibles {
    ofertas: OfertaEnvio[];
    vehiculo: { id: string; nombre: string } | null;
    aviso: string | null;
}

export async function listarOfertas(): Promise<OfertasDisponibles> {
    const r = await llamarApi<{
        exito: true;
        ofertas: OfertaEnvio[];
        vehiculo?: { id: string; nombre: string };
        aviso?: string;
    }>('/api/asignaciones/disponibles', { metodo: 'GET', conAuth: true });

    if (!r.exito) return { ofertas: [], vehiculo: null, aviso: (r as any).error ?? null };
    return { ofertas: r.ofertas ?? [], vehiculo: r.vehiculo ?? null, aviso: r.aviso ?? null };
}

export type ResultadoTomar =
    | { exito: true; asignacion: AsignacionRegistro; envioCodigo: string }
    | { exito: false; error: string };

export async function tomarEnvio(envioCodigo: string): Promise<ResultadoTomar> {
    const r = await llamarApi<{
        exito: true;
        asignacion: AsignacionRegistro;
        envioCodigo: string;
    }>(`/api/asignaciones/${encodeURIComponent(envioCodigo)}/tomar`, {
        metodo: 'POST',
        conAuth: true,
    });

    if (!r.exito) return { exito: false, error: (r as any).error ?? 'No se pudo tomar el envío.' };
    return { exito: true, asignacion: r.asignacion, envioCodigo: r.envioCodigo };
}

export interface ReputacionDetallada {
    cantidad: number;
    promedio: number | null;
    distribucion: Record<'1' | '2' | '3' | '4' | '5', number>;
    ultimas: { puntaje: number; comentario: string | null; creadoEn: string; envioCodigo?: string }[];
}

export async function obtenerReputacion(): Promise<ReputacionDetallada | null> {
    const r = await llamarApi<{ exito: true; reputacion: ReputacionDetallada }>(
        '/api/asignaciones/reputacion',
        { metodo: 'GET', conAuth: true }
    );
    return r.exito ? r.reputacion : null;
}

export async function obtenerAsignacionActiva(): Promise<AsignacionRegistro | null> {
    const r = await llamarApi<{ exito: true; asignacion: AsignacionRegistro | null }>(
        '/api/asignaciones/activa',
        { metodo: 'GET', conAuth: true }
    );
    return r.exito ? r.asignacion : null;
}

export type ResultadoEntrega =
    | { exito: true; asignacion: AsignacionRegistro }
    | { exito: false; error: string; codigo?: 'pin_incorrecto' | 'pin_bloqueado'; intentosRestantes?: number };

export async function completarAsignacion(
    codigo: string,
    entrega: { pin: string; foto: string }
): Promise<ResultadoEntrega> {
    const r = (await llamarApi<{ exito: true; asignacion: AsignacionRegistro }>(
        `/api/asignaciones/${encodeURIComponent(codigo)}/completar`,
        { metodo: 'POST', conAuth: true, cuerpo: entrega }
    )) as any;
    if (r.exito) return { exito: true, asignacion: r.asignacion };
    return {
        exito: false,
        error: r.error ?? 'No se pudo cerrar la entrega.',
        codigo: r.codigo,
        intentosRestantes: r.intentosRestantes,
    };
}

export async function consultarHistorialChofer(): Promise<AsignacionRegistro[] | null> {
    const r = await llamarApi<{ exito: true; asignaciones: AsignacionRegistro[] }>(
        '/api/asignaciones',
        { metodo: 'GET', conAuth: true }
    );
    return r.exito && Array.isArray(r.asignaciones) ? r.asignaciones : null;
}

export async function listarAsignaciones(): Promise<AsignacionRegistro[]> {
    return (await consultarHistorialChofer()) ?? [];
}

export interface PuntoGps {
    lat: number;
    lng: number;
    precision?: number | null;
    rumbo?: number | null;
    velocidad?: number | null;
}

export type ResultadoUbicacion = { exito: true } | { exito: false; sinViaje: boolean; error: string };

export async function publicarUbicacion(punto: PuntoGps): Promise<ResultadoUbicacion> {
    const r = (await llamarApi<{ exito: true }>('/api/asignaciones/ubicacion', {
        metodo: 'POST',
        cuerpo: punto,
        conAuth: true,
    })) as any;
    if (r.exito) return { exito: true };
    return { exito: false, sinViaje: r.codigo === 'sin_viaje', error: r.error ?? 'No se pudo compartir la ubicación.' };
}
