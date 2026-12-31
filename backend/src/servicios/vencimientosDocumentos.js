import { registrarEvento } from '../outbox/index.js';
import { log } from '../observabilidad/logger.js';
import { avisoQueCorresponde, hoyArgentina } from './documentacionChofer.js';

const COLUMNA_AVISO = { 30: 'aviso_30_en', 7: 'aviso_7_en', vencido: 'aviso_vencido_en' };

/**
 * Trabajo diario: avisa al chofer cuando un documento vence en 30 días, en 7
 * días y cuando venció. Cada aviso sale una sola vez por documento; al cargar
 * uno nuevo se vuelven a habilitar.
 */
export async function avisarDocumentosPorVencer(pool, hoy = hoyArgentina()) {
    const cliente = await pool.connect();
    let avisos = 0;
    try {
        await cliente.query('BEGIN');
        const { rows } = await cliente.query(
            `SELECT d.id, d.tipo, to_char(d.vence_en, 'YYYY-MM-DD') AS vence_en, EXTRACT(EPOCH FROM d.actualizado_en)::text AS version, d.aviso_30_en, d.aviso_7_en, d.aviso_vencido_en,
                    c.usuario_id, c.codigo
             FROM documentos_chofer d
             JOIN choferes c ON c.id = d.chofer_id
             JOIN usuarios u ON u.id = c.usuario_id AND u.eliminado_en IS NULL
             WHERE d.vence_en IS NOT NULL AND d.vence_en <= $1::date + 30
             FOR UPDATE OF d SKIP LOCKED`,
            [hoy]
        );
        for (const d of rows) {
            const aviso = avisoQueCorresponde(d, hoy);
            if (!aviso) continue;
            await cliente.query(`UPDATE documentos_chofer SET ${COLUMNA_AVISO[aviso]} = now() WHERE id = $1`, [d.id]);
            const venceEn = d.vence_en;
            await registrarEvento(cliente, {
                tipoAgregado: 'chofer',
                idAgregado: d.codigo,
                tipo: 'chofer.documento_por_vencer',
                datos: { usuarioId: d.usuario_id, tipoDocumento: d.tipo, venceEn, etapa: aviso, version: d.version, vencido: aviso === 'vencido' },
            });
            avisos++;
        }
        await cliente.query('COMMIT');
        if (avisos) log().info({ avisos }, 'Avisos de documentación de choferes');
        return avisos;
    } catch (e) {
        await cliente.query('ROLLBACK').catch(() => {});
        throw e;
    } finally {
        cliente.release();
    }
}
