// Escaneo del DNI desde el teléfono (pendiente #3). La computadora pide un
// código y lo muestra como QR; el teléfono lo abre en la Web App, escanea y
// manda el resultado; la computadora lo recibe y sigue con la postulación.
import type { RealtimeChannel } from '@supabase/supabase-js';
import { llamarApi } from './api';
import { obtenerClienteRealtime } from './realtimeCliente';

export type EstadoTraspaso = 'pendiente' | 'abierto' | 'completado' | 'usado' | 'cancelado' | 'vencido';

export interface TraspasoNuevo {
    id: number;
    expiraEn: string;
    enlace: string;
    /** QR en PNG (data URL); null si el servidor no pudo generarlo. */
    qr: string | null;
}

/** Lo que mide el teléfono: el mismo resultado del escáner, sin el parseo. */
export interface ResultadoTraspaso {
    dniEscaneado: string;
    selfieBase64: string | null;
    dniFrenteBase64: string | null;
    livenessOk: boolean;
}

type Error = { exito: false; error: string };

export async function crearTraspaso(
    datos: { nombreCompleto: string; dni: string },
    urlBase: string,
): Promise<{ exito: true; traspaso: TraspasoNuevo } | Error> {
    const r = await llamarApi<{ exito: true; traspaso: TraspasoNuevo }>('/api/identidad/traspasos', {
        metodo: 'POST',
        cuerpo: { ...datos, urlBase },
        conAuth: true,
    });
    return r.exito ? { exito: true, traspaso: r.traspaso } : { exito: false, error: r.error };
}

export async function consultarTraspaso(
    id: number,
): Promise<{ exito: true; estado: EstadoTraspaso; resultado?: ResultadoTraspaso } | Error> {
    const r = await llamarApi<{ exito: true; traspaso: { estado: EstadoTraspaso; resultado?: ResultadoTraspaso } }>(
        `/api/identidad/traspasos/${id}`,
        { conAuth: true },
    );
    return r.exito ? { exito: true, estado: r.traspaso.estado, resultado: r.traspaso.resultado } : { exito: false, error: r.error };
}

export async function cancelarTraspaso(id: number): Promise<void> {
    await llamarApi(`/api/identidad/traspasos/${id}`, { metodo: 'DELETE', conAuth: true });
}

/** En el teléfono: el nombre y el DNI que cargó la computadora. */
export async function abrirTraspaso(
    codigo: string,
): Promise<{ exito: true; nombreCompleto: string; dni: string; expiraEn?: string } | Error> {
    const r = await llamarApi<{ exito: true; traspaso: { nombreCompleto: string; dni: string; expiraEn?: string } }>(
        `/api/identidad/traspasos/codigo/${encodeURIComponent(codigo)}`,
    );
    return r.exito ? { exito: true, nombreCompleto: r.traspaso.nombreCompleto, dni: r.traspaso.dni, expiraEn: r.traspaso.expiraEn } : { exito: false, error: r.error };
}

export async function enviarResultadoTraspaso(
    codigo: string,
    resultado: ResultadoTraspaso,
): Promise<{ exito: true; mensaje: string } | Error> {
    const r = await llamarApi<{ exito: true; mensaje: string }>(
        `/api/identidad/traspasos/codigo/${encodeURIComponent(codigo)}`,
        { metodo: 'POST', cuerpo: resultado },
    );
    return r.exito ? { exito: true, mensaje: r.mensaje } : { exito: false, error: r.error };
}

/**
 * Avisa cuando cambia el traspaso (Realtime). Devuelve null si Realtime no
 * está disponible: en ese caso la pantalla consulta cada pocos segundos.
 */
export async function escucharTraspaso(id: number, alCambiar: () => void): Promise<{ cerrar: () => void } | null> {
    const supa = await obtenerClienteRealtime();
    if (!supa) return null;
    let canal: RealtimeChannel;
    try {
        canal = supa
            .channel(`traspaso-${id}`)
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'traspasos_identidad', filter: `id=eq.${id}` }, () =>
                alCambiar(),
            )
            .subscribe();
    } catch {
        return null;
    }
    return { cerrar: () => void supa.removeChannel(canal) };
}
