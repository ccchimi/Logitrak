import { llamarApi } from './api';
import type { UbicacionChofer } from '../helpers/ubicacion';

export type EstadoEnvio = 'pendiente' | 'asignado' | 'en_viaje' | 'entregado' | 'cancelado';

export type EstadoPago = 'pendiente' | 'pagado' | 'rechazado' | 'reembolsado';

export type TipoEventoEnvio =
    | 'creado'
    | 'asignado'
    | 'chofer_en_camino'
    | 'retirado'
    | 'en_viaje'
    | 'entregado'
    | 'sla_excedido'
    | 'cancelado';

export interface Envio {
    id: number;
    codigo: string;
    clienteId: number;
    cotizacionId: number | null;
    choferId: number | null;
    choferNombre: string | null;
    choferCodigo: string | null;
    choferTelefono: string | null;
    choferVehiculoId: string | null;
    choferVehiculo: string | null;
    origen: string;
    destino: string;
    origenLat: number | null;
    origenLng: number | null;
    destinoLat: number | null;
    destinoLng: number | null;
    descripcionCarga: string | null;
    categoriaCarga: string | null;
    pesoKg: number | null;
    bultos: number | null;
    vehiculoId: string | null;
    vehiculoNombre: string | null;
    distanciaKm: number | null;
    precio: number;
    moneda: string;
    estado: EstadoEnvio;
    estadoPago: EstadoPago;
    ofertaVenceEn: string | null;
    pagoVenceEn?: string | null;
    archivadoEn: string | null;
    archivadoMotivo: string | null;
    slaMin: number | null;
    slaVenceEn: string | null;
    slaExcedido?: boolean;
    retiradoEn?: string | null;
    creadoEn: string;
    actualizadoEn: string;
    entregadoEn: string | null;
}

export interface EventoEnvio {
    id: number;
    tipo: TipoEventoEnvio;
    titulo: string;
    detalle: string | null;
    lat: number | null;
    lng: number | null;
    creadoEn: string;
}

export interface MetricasEnvios {
    total: number;
    enViaje: number;
    pendientes: number;
    entregados: number;
    cancelados: number;
    cumplimiento: number;
}

export interface DatosNuevoEnvio {
    cotizacionId?: number | null;
    cotizacionCodigo?: string | null;
    origenLat?: number | null;
    origenLng?: number | null;
    destinoLat?: number | null;
    destinoLng?: number | null;
    slaMin?: number | null;
}

export async function crearEnvio(
    datos: DatosNuevoEnvio
): Promise<{ exito: true; envio: Envio } | { exito: false; error: string }> {
    const r = await llamarApi<{ exito: true; envio: Envio }>('/api/envios', {
        metodo: 'POST',
        cuerpo: datos,
        conAuth: true,
    });
    return r.exito ? { exito: true, envio: r.envio } : { exito: false, error: r.error };
}

export interface PaginaEnvios {
    envios: Envio[];
    /** Cursor de la página siguiente, o null si no hay más. */
    siguiente: string | null;
}

/** Una página del listado, del más nuevo al más viejo. */
export async function listarPaginaEnvios(
    { estado, limite = 20, cursor, q }: { estado?: EstadoEnvio; limite?: number; cursor?: string | null; q?: string } = {}
): Promise<{ exito: true; pagina: PaginaEnvios } | { exito: false; sinConexion?: boolean; error: string }> {
    const params = new URLSearchParams({ limite: String(limite) });
    if (estado) params.set('estado', estado);
    if (cursor) params.set('cursor', cursor);
    if (q?.trim()) params.set('q', q.trim());
    const r = await llamarApi<{ exito: true; envios: Envio[]; siguiente: string | null }>(`/api/envios?${params}`, {
        conAuth: true,
    });
    if (!r.exito) return { ...r, error: r.error || 'No se pudieron cargar los envíos.' };
    return { exito: true, pagina: { envios: r.envios, siguiente: r.siguiente ?? null } };
}

export interface ResumenEnvios {
    cantidad: number;
    totalPagado: number;
    conSla: number;
    slaCumplido: number;
    /** Porcentaje de los envíos con plazo de retiro que lo cumplieron; null si no hay ninguno. */
    cumplimientoSla: number | null;
}

export async function obtenerResumenEnvios(estado?: EstadoEnvio): Promise<ResumenEnvios | null> {
    const qs = estado ? `?estado=${encodeURIComponent(estado)}` : '';
    const r = await llamarApi<{ exito: true; resumen: ResumenEnvios }>(`/api/envios/resumen${qs}`, { conAuth: true });
    return r.exito ? r.resumen : null;
}

export async function listarEnvios(estado?: EstadoEnvio): Promise<Envio[]> {
    const qs = estado ? `?estado=${encodeURIComponent(estado)}` : '';
    const r = await llamarApi<{ exito: true; envios: Envio[] }>(`/api/envios${qs}`, { conAuth: true });
    return r.exito ? r.envios : [];
}

export interface PagoDeEnvio {
    codigo: string;
    metodo: 'mercadopago' | 'modo' | 'tarjeta';
    monto: number;
    moneda: string;
    estado: 'pendiente' | 'aprobado' | 'rechazado' | 'cancelado' | 'expirado' | 'reembolsado';
    modoProc: 'sandbox' | 'real';
    tarjetaMarca: string | null;
    tarjetaUltimos: string | null;
    cuotas: number | null;
    comprobante: string | null;
    pagoExtId: string | null;
    creadoEn: string;
    pagadoEn: string | null;
    reembolsadoEn: string | null;
    reembolsoPendiente: string | null;
}

export interface EntregaEnvio {
    pin?: string;
    pinBloqueado: boolean;
    fotoUrl: string | null;
    conFoto: boolean;
}

export interface Valoracion {
    puntaje: number;
    comentario: string | null;
    creadoEn: string;
    envioCodigo?: string;
}

export interface ReputacionChofer {
    cantidad: number;
    promedio: number | null;
}

export interface DetalleEnvio {
    hayChofer?: boolean | null;
    envio: Envio;
    eventos: EventoEnvio[];
    pagos: PagoDeEnvio[];
    entrega?: EntregaEnvio | null;
    valoracion?: Valoracion | null;
    reputacionChofer?: ReputacionChofer | null;
    ubicacionChofer?: UbicacionChofer | null;
    chat?: { abierto: boolean; mensajes: number; noLeidos: number } | null;
}

export async function obtenerEnvio(codigo: string): Promise<DetalleEnvio | null> {
    const r = await llamarApi<{ exito: true } & DetalleEnvio>(
        `/api/envios/${encodeURIComponent(codigo)}`,
        { conAuth: true }
    );
    return r.exito
        ? {
              envio: r.envio,
              hayChofer: r.hayChofer,
              eventos: r.eventos,
              pagos: r.pagos ?? [],
              entrega: r.entrega ?? null,
              valoracion: r.valoracion ?? null,
              reputacionChofer: r.reputacionChofer ?? null,
              ubicacionChofer: r.ubicacionChofer ?? null,
              chat: r.chat ?? null,
          }
        : null;
}

export type ResultadoValoracion = { exito: true; valoracion: Valoracion } | { exito: false; error: string };

export async function valorarEnvio(codigo: string, puntaje: number, comentario?: string): Promise<ResultadoValoracion> {
    const r = await llamarApi<{ exito: true; valoracion: Valoracion }>(
        `/api/envios/${encodeURIComponent(codigo)}/valoracion`,
        { metodo: 'POST', conAuth: true, cuerpo: { puntaje, ...(comentario ? { comentario } : {}) } }
    );
    if (r.exito) return { exito: true, valoracion: r.valoracion };
    return { exito: false, error: r.error || 'No se pudo guardar la calificación.' };
}

export type ResultadoAccionAdmin = { exito: boolean; mensaje: string };

export async function archivarEnvio(
    codigo: string,
    opciones: { motivo?: string; reembolsar?: boolean } = {}
): Promise<ResultadoAccionAdmin> {
    const r = await llamarApi<{ exito: boolean; mensaje: string }>(
        `/api/envios/${encodeURIComponent(codigo)}/archivar`,
        { metodo: 'POST', cuerpo: opciones, conAuth: true }
    );
    return {
        exito: Boolean(r.exito),
        mensaje: ('mensaje' in r && r.mensaje) || ('error' in r && r.error) || 'No se pudo archivar el envío.',
    };
}

export async function reembolsarEnvio(codigo: string): Promise<ResultadoAccionAdmin> {
    const r = await llamarApi<{ exito: boolean; mensaje: string }>(
        `/api/envios/${encodeURIComponent(codigo)}/reembolsar`,
        { metodo: 'POST', conAuth: true }
    );
    return {
        exito: Boolean(r.exito),
        mensaje: ('mensaje' in r && r.mensaje) || ('error' in r && r.error) || 'No se pudo emitir la devolución.',
    };
}

export async function cancelarEnvio(codigo: string): Promise<ResultadoAccionAdmin> {
    const r = await llamarApi<{ exito: boolean; mensaje: string }>(
        `/api/envios/${encodeURIComponent(codigo)}/cancelar`,
        { metodo: 'POST', conAuth: true }
    );
    return {
        exito: Boolean(r.exito),
        mensaje: ('mensaje' in r && r.mensaje) || ('error' in r && r.error) || 'No se pudo cancelar el envío.',
    };
}

// El admin cancela un envío en curso (paquete dañado, problema del chofer o del
// cliente): se devuelve el importe, se archiva y se les avisa a los dos.
export async function cancelarEnvioPorEquipo(codigo: string, motivo: string): Promise<ResultadoAccionAdmin> {
    const r = await llamarApi<{ exito: boolean; mensaje: string }>(
        `/api/envios/${encodeURIComponent(codigo)}/cancelar-por-equipo`,
        { metodo: 'POST', conAuth: true, cuerpo: { motivo } }
    );
    return {
        exito: Boolean(r.exito),
        mensaje: ('mensaje' in r && r.mensaje) || ('error' in r && r.error) || 'No se pudo cancelar el envío.',
    };
}

export interface NuevoEvento {
    tipo: TipoEventoEnvio;
    titulo: string;
    detalle?: string;
    lat?: number;
    lng?: number;
    choferNombre?: string;
}

export async function agregarEvento(
    codigo: string,
    evento: NuevoEvento
): Promise<{ envio: Envio; evento: EventoEnvio } | null> {
    const r = await llamarApi<{ exito: true; envio: Envio; evento: EventoEnvio }>(
        `/api/envios/${encodeURIComponent(codigo)}/eventos`,
        { metodo: 'POST', cuerpo: evento, conAuth: true }
    );
    return r.exito ? { envio: r.envio, evento: r.evento } : null;
}

export async function obtenerMetricas(): Promise<MetricasEnvios | null> {
    const r = await llamarApi<{ exito: true; metricas: MetricasEnvios }>('/api/envios/metricas', {
        conAuth: true,
    });
    return r.exito ? r.metricas : null;
}

export type ResultadoComprobante =
    | { exito: true; archivo: string; pdfBase64: string }
    | { exito: false; error: string };

/** RF14: comprobante del envío en PDF (lo devuelve en base64 para guardarlo). */
export async function obtenerComprobante(codigo: string): Promise<ResultadoComprobante> {
    const r = await llamarApi<{ exito: true; archivo: string; pdfBase64: string }>(
        `/api/envios/${encodeURIComponent(codigo)}/comprobante`,
        { conAuth: true, encabezados: { Accept: 'application/json' } }
    );
    if (r.exito) return { exito: true, archivo: r.archivo, pdfBase64: r.pdfBase64 };
    return { exito: false, error: r.error || 'No se pudo generar el comprobante.' };
}
