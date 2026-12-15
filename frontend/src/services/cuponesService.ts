import { llamarApi } from './api';

export interface Cupon {
    id: number;
    codigo: string;
    envioId: number | null;
    descuentoPct: number;
    motivo: string;
    estado: 'activo' | 'usado' | 'vencido';
    creadoEn: string;
    venceEn?: string | null;
    usadoEn: string | null;
    usadoEnvioCodigo?: string | null;
}

export async function listarCupones(): Promise<Cupon[] | null> {
    const r = await llamarApi<{ exito: true; cupones: Cupon[] }>('/api/cupones', { conAuth: true });
    return r.exito && Array.isArray(r.cupones) ? r.cupones : null;
}

