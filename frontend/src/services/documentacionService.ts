import { llamarApi } from './api';
import type { TipoDocumento } from '../helpers/documentacionChofer';

export type EstadoDocumento = 'pendiente' | 'aprobado' | 'rechazado';

export interface DocumentoChofer {
    tipo: TipoDocumento;
    nombre: string;
    venceEn: string | null;
    emitidoEn: string | null;
    detalle: Record<string, unknown>;
    estado: EstadoDocumento;
    motivoRechazo: string | null;
    revisadoEn: string | null;
    actualizadoEn: string;
    tieneFoto: boolean;
    fotoUrl?: string | null;
}

export interface EstadoDocumentacion {
    completa: boolean;
    faltantes: TipoDocumento[];
    vencidos: TipoDocumento[];
    porVencer: TipoDocumento[];
    rechazados: TipoDocumento[];
    pendientes: TipoDocumento[];
    puedeTrabajar: boolean;
    bloqueo: string | null;
}

export interface VehiculoDeclarado {
    id: string | null;
    patente: string | null;
    marcaModelo: string | null;
    anio: number | null;
}

export interface DocumentoPorRevisar {
    chofer: { codigo: string; nombreCompleto: string; vehiculo: string | null; patente: string | null };
    documento: DocumentoChofer;
}

type Resultado<T> = ({ exito: true } & T) | { exito: false; error: string };

const SIN_CONEXION = 'No pudimos conectarnos. Revisá tu conexión y volvé a intentar.';

export async function miDocumentacion(): Promise<Resultado<{ vehiculo: VehiculoDeclarado; documentos: DocumentoChofer[]; estado: EstadoDocumentacion }>> {
    const r = await llamarApi<{ exito: true; vehiculo: VehiculoDeclarado; documentos: DocumentoChofer[]; estado: EstadoDocumentacion }>(
        '/api/choferes/yo/documentacion',
        { conAuth: true }
    );
    if (!r.exito) return { exito: false, error: r.error || SIN_CONEXION };
    return { exito: true, vehiculo: r.vehiculo, documentos: r.documentos, estado: r.estado };
}

export async function subirDocumento(
    tipo: TipoDocumento,
    cuerpo: Record<string, unknown>
): Promise<Resultado<{ mensaje: string; documento: DocumentoChofer; estado: EstadoDocumentacion }>> {
    const r = await llamarApi<{ exito: true; mensaje: string; documento: DocumentoChofer; estado: EstadoDocumentacion }>(
        `/api/choferes/yo/documentacion/${tipo}`,
        { metodo: 'PUT', conAuth: true, cuerpo }
    );
    if (!r.exito) return { exito: false, error: r.error || 'No pudimos guardar el documento.' };
    return { exito: true, mensaje: r.mensaje, documento: r.documento, estado: r.estado };
}

export async function documentosPorRevisar(): Promise<Resultado<{ pendientes: DocumentoPorRevisar[] }>> {
    const r = await llamarApi<{ exito: true; pendientes: DocumentoPorRevisar[] }>('/api/choferes/documentacion/pendientes', { conAuth: true });
    return r.exito ? { exito: true, pendientes: r.pendientes } : { exito: false, error: r.error || SIN_CONEXION };
}

export async function fichaDocumental(codigo: string): Promise<Resultado<{
    vehiculo: VehiculoDeclarado; cuit: string | null; documentos: DocumentoChofer[]; estado: EstadoDocumentacion;
}>> {
    const r = await llamarApi<{ exito: true; vehiculo: VehiculoDeclarado; cuit: string | null; documentos: DocumentoChofer[]; estado: EstadoDocumentacion }>(
        `/api/choferes/${encodeURIComponent(codigo)}/documentacion`,
        { conAuth: true }
    );
    if (!r.exito) return { exito: false, error: r.error || SIN_CONEXION };
    return { exito: true, vehiculo: r.vehiculo, cuit: r.cuit, documentos: r.documentos, estado: r.estado };
}

export async function revisarDocumento(
    codigo: string,
    tipo: TipoDocumento,
    revision: { aprobado: boolean; motivo?: string }
): Promise<Resultado<{ mensaje: string }>> {
    const r = await llamarApi<{ exito: true; mensaje: string }>(
        `/api/choferes/${encodeURIComponent(codigo)}/documentacion/${tipo}/revision`,
        { metodo: 'POST', conAuth: true, cuerpo: revision }
    );
    return r.exito ? { exito: true, mensaje: r.mensaje } : { exito: false, error: r.error || 'No pudimos guardar la revisión.' };
}
