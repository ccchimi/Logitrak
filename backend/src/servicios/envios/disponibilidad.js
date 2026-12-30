import { estadoDocumentacion } from '../documentacionChofer.js';
import { puedeLlevar, tieneViajeEnCurso } from './compatibilidad.js';

// null permite desplegar las aplicaciones de choferes antes de exigir la señal.
export async function disponibilidad(db, envioId, env = process.env) {
    if (env.DISPONIBILIDAD_PREPAGO !== 'true') return null;
    const { rows } = await db.query(
        `SELECT c.documentacion_obligatoria,
                COALESCE((SELECT json_agg(json_build_object(
                    'tipo', d.tipo, 'estado', d.estado, 'vence_en', d.vence_en))
                    FROM documentos_chofer d WHERE d.chofer_id = c.id), '[]') AS documentos
         FROM envios e
         JOIN choferes c ON c.disponible_hasta > now()
         JOIN usuarios u ON u.id = c.usuario_id AND u.rol = 'chofer' AND u.eliminado_en IS NULL
         JOIN vehiculos v ON v.id = c.vehiculo_id
         WHERE e.id = $1 AND e.estado = 'pendiente' AND e.archivado_en IS NULL
           AND e.chofer_id IS NULL AND e.cliente_id <> c.usuario_id
           AND NOT ${tieneViajeEnCurso('c.id')} AND ${puedeLlevar()}`,
        [envioId]
    );
    return rows.some(c => estadoDocumentacion(c.documentos, {
        obligatoria: c.documentacion_obligatoria,
    }).puedeTrabajar);
}
