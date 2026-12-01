import { llamarApi } from './api';

export type ResultadoArrepentimiento = { exito: true; codigo: string; mensaje: string } | { exito: false; error: string };

/** Botón de arrepentimiento: no necesita sesión. */
export async function enviarArrepentimiento(datos: {
    nombre: string;
    contacto: string;
    codigoEnvio?: string;
    detalle?: string;
}): Promise<ResultadoArrepentimiento> {
    const r = await llamarApi<{ exito: true; codigo: string; mensaje: string }>('/api/arrepentimientos', {
        metodo: 'POST',
        cuerpo: datos,
    });
    if (!r.exito) return { exito: false, error: r.error || 'No pudimos registrar el pedido. Probá de nuevo en un rato.' };
    return { exito: true, codigo: r.codigo, mensaje: r.mensaje };
}

export type PedidoArrepentimiento = {
    codigo: string;
    nombre: string;
    contacto: string;
    codigoEnvio: string | null;
    envioEncontrado: boolean;
    ticket: string | null;
    detalle: string | null;
    creadoEn: string;
    atendidoEn: string | null;
};

export async function listarArrepentimientos(): Promise<PedidoArrepentimiento[] | null> {
    const r = await llamarApi<{ exito: true; pedidos: PedidoArrepentimiento[] }>('/api/arrepentimientos', {
        conAuth: true,
    });
    return r.exito ? r.pedidos : null;
}

export async function marcarArrepentimientoAtendido(codigo: string): Promise<boolean> {
    const r = await llamarApi(`/api/arrepentimientos/${encodeURIComponent(codigo)}/atendido`, {
        metodo: 'POST',
        conAuth: true,
    });
    return r.exito;
}
