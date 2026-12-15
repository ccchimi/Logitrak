import type { RealtimeChannel } from '@supabase/supabase-js';
import { obtenerClienteRealtime } from './realtimeCliente';

export { olvidarCredencialRealtime } from './realtimeCliente';

export interface SuscripcionSoporte {
    cerrar: () => void;
}

export async function escucharMensajes(
    ticketId: number,
    alLlegar: () => void,
    alConectar?: (conectado: boolean) => void
): Promise<SuscripcionSoporte | null> {
    const supa = await obtenerClienteRealtime();
    if (!supa) return null;

    let canal: RealtimeChannel;
    try {
        canal = supa
            .channel(`soporte-${ticketId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'soporte_mensajes',
                    filter: `ticket_id=eq.${ticketId}`,
                },
                () => alLlegar()
            )
            .subscribe(estado => {
                if (estado === 'SUBSCRIBED') alConectar?.(true);
                else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(estado)) alConectar?.(false);
            });
    } catch {
        return null;
    }

    return {
        cerrar: () => {
            void supa.removeChannel(canal);
        },
    };
}
