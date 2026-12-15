import { listarPaginaEnvios, obtenerEnvio, type Envio, type EstadoEnvio, type PagoDeEnvio } from './enviosService';

export const filtros = [
    'Todos', 'Pendiente de pago', 'Pago en procesamiento', 'Pago rechazado',
    'Buscando chofer', 'Chofer asignado', 'En viaje', 'Entregado', 'Cancelado', 'Reembolsado',
] as const;
export type Filtro = typeof filtros[number];
export type Viaje = { envio: Envio; estado: Exclude<Filtro, 'Todos'> | 'Estado no disponible' };

const estados: Partial<Record<Filtro, EstadoEnvio>> = {
    'Pendiente de pago': 'pendiente', 'Pago en procesamiento': 'pendiente',
    'Pago rechazado': 'pendiente', 'Buscando chofer': 'pendiente',
    'Chofer asignado': 'asignado', 'En viaje': 'en_viaje', Entregado: 'entregado', Cancelado: 'cancelado',
};

export function impago(e: Envio) {
    return e.estado === 'pendiente' && (e.estadoPago === 'pendiente' || e.estadoPago === 'rechazado');
}

export function estadoVisible(e: Envio, pagos: PagoDeEnvio[] = []): Viaje['estado'] {
    if (e.estadoPago === 'reembolsado') return 'Reembolsado';
    switch (e.estado) {
        case 'cancelado': return 'Cancelado';
        case 'entregado': return 'Entregado';
        case 'en_viaje': return 'En viaje';
        case 'asignado': return 'Chofer asignado';
        case 'pendiente':
            if (e.estadoPago === 'pagado') return 'Buscando chofer';
            if (!impago(e)) break;
            if (pagos.some(p => p.estado === 'aprobado' ||
                (p.estado === 'pendiente' && p.modoProc === 'real' && p.pagoExtId))) {
                return 'Pago en procesamiento';
            }
            return e.estadoPago === 'rechazado' || pagos[0]?.estado === 'rechazado'
                ? 'Pago rechazado' : 'Pendiente de pago';
    }
    return 'Estado no disponible';
}

export function puedePagar({ envio, estado }: Viaje, clienteId?: number) {
    return clienteId != null && envio.clienteId === clienteId && !envio.archivadoEn &&
        (estado === 'Pendiente de pago' || estado === 'Pago rechazado') &&
        (!envio.pagoVenceEn || Date.parse(envio.pagoVenceEn) > Date.now());
}

export async function verificarViaje(codigo: string): Promise<Viaje | null> {
    const d = await obtenerEnvio(codigo);
    return d && d.envio.codigo === codigo ? { envio: d.envio, estado: estadoVisible(d.envio, d.pagos) } : null;
}

export const normalizar = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export async function obtenerPanelEnvios(
    filtro: Filtro, busqueda: string, cursor: string | null, vigente: () => boolean,
) {
    const r = await listarPaginaEnvios({ estado: estados[filtro], cursor, limite: 20 });
    if (!r.exito) throw new Error(r.sinConexion ? 'Sin conexión. Revisá tu red e intentá de nuevo.'
        : 'El servidor no pudo cargar los envíos. Volvé a intentarlo.');
    const envios = r.pagina.envios.filter(e => !e.archivadoEn && (!busqueda ||
        normalizar([e.codigo, e.origen, e.destino, e.choferNombre, e.choferCodigo].join(' ')).includes(busqueda)));
    const viajes: Viaje[] = envios.map(envio => ({ envio, estado: estadoVisible(envio) }));
    const pendientes = viajes.filter(v => impago(v.envio) && filtro !== 'Buscando chofer' && filtro !== 'Reembolsado');
    let incompleto = false;
    for (let i = 0; i < pendientes.length && vigente(); i += 3) {
        await Promise.all(pendientes.slice(i, i + 3).map(async v => {
            const actual = await verificarViaje(v.envio.codigo);
            if (actual) Object.assign(v, actual);
            else incompleto = true;
        }));
    }
    if (incompleto && filtro !== 'Todos') {
        throw new Error('No pudimos comprobar todos los pagos para este filtro. Volvé a intentarlo.');
    }
    return {
        viajes: viajes.filter(v => !v.envio.archivadoEn && (filtro === 'Todos' || v.estado === filtro)),
        siguiente: r.pagina.siguiente,
    };
}
