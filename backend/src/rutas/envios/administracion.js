// Acciones del equipo: desbloquear el PIN, reembolsar, cancelar, archivar y desarchivar.
import { Router } from 'express';
import { consultar, pool } from '../../db/pool.js';
import { autenticar } from '../../middleware/auth.js';
import { reembolsarPagoDelEnvio } from '../../servicios/pagos/reembolsos.js';
import { registrarError } from '../../observabilidad/logger.js';
import { exigirPermiso } from '../../middleware/permisos.js';
import { registrarEvento } from '../../outbox/index.js';
import { buscarEnvioPorCodigo } from './comun.js';

export const rutasAdministracion = Router();

const MENSAJE_REEMBOLSO = {
    reembolsado: 'El importe se devolvió al medio de pago original.',
    sin_pago: 'Este envío no tiene ningún pago aprobado para devolver.',
    reintentar: 'La pasarela no respondió. Probá de nuevo en un rato.',
    reembolso_pendiente: 'Mercado Pago rechazó la devolución. Quedó anotada para resolverla a mano.',
};

rutasAdministracion.post('/:codigo/pin/desbloquear', autenticar, exigirPermiso('envios.desbloquear_pin'), async (req, res) => {
    const { rowCount } = await consultar(
        `UPDATE envios SET pin_intentos = 0, pin_bloqueado_en = NULL, actualizado_en = now()
         WHERE codigo = $1 AND estado IN ('pendiente', 'asignado', 'en_viaje')`,
        [req.params.codigo]
    );
    if (!rowCount) return res.status(404).json({ exito: false, error: 'Envío en curso no encontrado.' });
    return res.json({ exito: true });
});

rutasAdministracion.post('/:codigo/reembolsar', autenticar, exigirPermiso('envios.reembolsar'), async (req, res) => {
    const envio = await buscarEnvioPorCodigo(req.params.codigo);
    if (!envio) return res.status(404).json({ exito: false, error: 'Envío no encontrado.' });

    const cliente = await pool.connect();
    try {
        await cliente.query('BEGIN');
        const r = await reembolsarPagoDelEnvio(cliente, envio.id, { actorId: req.usuario.id, accion: 'reembolso' });

        if (r.estado === 'reintentar') {
            await cliente.query('ROLLBACK');
            return res.status(502).json({ exito: false, error: MENSAJE_REEMBOLSO.reintentar, motivo: r.motivo });
        }
        if (r.estado === 'sin_pago') {
            await cliente.query('ROLLBACK');
            return res.status(409).json({ exito: false, error: MENSAJE_REEMBOLSO.sin_pago });
        }

        const devuelto = r.estado === 'reembolsado';
        if (devuelto) {
            await cliente.query(
                `UPDATE envios SET estado_pago = 'reembolsado', actualizado_en = now() WHERE id = $1`,
                [envio.id]
            );
        }

        await cliente.query(
            `INSERT INTO envio_eventos (envio_id, tipo, titulo, detalle) VALUES ($1, 'cancelado', $2, $3)`,
            [
                envio.id,
                devuelto ? 'Devolución emitida' : 'Devolución pendiente',
                devuelto
                    ? `Un administrador devolvió el importe del envío.`
                    : `Un administrador pidió la devolución, pero la pasarela la rechazó: ${r.motivo}`,
            ]
        );

        await cliente.query('COMMIT');
        return res.json({
            exito: devuelto,
            estado: r.estado,
            mensaje: MENSAJE_REEMBOLSO[r.estado],
            motivo: r.motivo ?? null,
        });
    } catch (e) {
        await cliente.query('ROLLBACK');
        registrarError(e, 'No se pudo reembolsar el envío');
        return res.status(500).json({ exito: false, error: 'No se pudo procesar la devolución.' });
    } finally {
        cliente.release();
    }
});

const textoDevolucion = (reembolsado) =>
    (reembolsado ? 'Se devolvió el importe.' : 'La devolución quedó pendiente de revisión.');

function mensajeCancelacion(estabaPago, reembolsado) {
    if (!estabaPago) return 'Envío cancelado y archivado. Les avisamos al cliente y al chofer.';
    if (reembolsado) return 'Envío cancelado y archivado. Se devolvió el importe y les avisamos al cliente y al chofer.';
    return 'Envío cancelado y archivado. La devolución quedó anotada para resolverla a mano.';
}

// Cancelación por el equipo: para cuando el viaje no puede seguir (el paquete
// llegó dañado, el chofer tuvo un inconveniente, el cliente reportó una falla).
// A diferencia de la del cliente, vale con chofer asignado o en viaje. Devuelve
// el importe si estaba pago, archiva el envío y les avisa al cliente y al chofer.
rutasAdministracion.post('/:codigo/cancelar-por-equipo', autenticar, exigirPermiso('envios.archivar'), async (req, res) => {
    const motivo = (req.body?.motivo || '').toString().trim().slice(0, 200);
    if (motivo.length < 5) {
        return res.status(400).json({ exito: false, error: 'Escribí el motivo de la cancelación: se lo mostramos al cliente y al chofer.' });
    }

    const cliente = await pool.connect();
    try {
        await cliente.query('BEGIN');
        const envio = (await cliente.query('SELECT * FROM envios WHERE codigo = $1 FOR UPDATE', [req.params.codigo])).rows[0];
        if (!envio) {
            await cliente.query('ROLLBACK');
            return res.status(404).json({ exito: false, error: 'Envío no encontrado.' });
        }
        const motivoNoCancelable = envio.archivado_en
            ? 'Este envío ya estaba archivado.'
            : { entregado: 'El envío ya fue entregado: no se puede cancelar.', cancelado: 'El envío ya estaba cancelado.' }[envio.estado];
        if (motivoNoCancelable) {
            await cliente.query('ROLLBACK');
            return res.status(409).json({ exito: false, error: motivoNoCancelable });
        }

        const estabaPago = envio.estado_pago === 'pagado';
        let reembolso = { estado: 'sin_pago' };
        if (estabaPago) {
            reembolso = await reembolsarPagoDelEnvio(cliente, envio.id, { actorId: req.usuario.id, accion: 'cancelacion' });
            if (reembolso.estado === 'reintentar') {
                await cliente.query('ROLLBACK');
                return res.status(502).json({
                    exito: false,
                    error: 'No pudimos contactar a la pasarela para devolver el importe. El envío no se canceló: probá de nuevo en un rato.',
                    motivo: reembolso.motivo,
                });
            }
        } else {
            await cliente.query(
                `UPDATE pagos SET estado = 'cancelado', actualizado_en = now() WHERE envio_id = $1 AND estado = 'pendiente'`,
                [envio.id]
            );
        }
        const reembolsado = reembolso.estado === 'reembolsado';

        await cliente.query(
            `UPDATE envios
             SET estado = 'cancelado',
                 estado_pago = CASE WHEN $4 THEN 'reembolsado' ELSE estado_pago END,
                 pin_entrega = NULL,
                 archivado_en = now(), archivado_por = $2, archivado_motivo = $3,
                 actualizado_en = now()
             WHERE id = $1`,
            [envio.id, req.usuario.id, motivo, reembolsado]
        );
        const devolucion = estabaPago ? textoDevolucion(reembolsado) : null;
        await cliente.query(
            `INSERT INTO envio_eventos (envio_id, tipo, titulo, detalle) VALUES ($1, 'cancelado', 'Cancelado por Logitrak', $2)`,
            [envio.id, [motivo, devolucion].filter(Boolean).join(' ')]
        );
        await registrarEvento(cliente, {
            tipoAgregado: 'envio',
            idAgregado: envio.codigo,
            tipo: 'envio.cancelado_por_equipo',
            datos: { clienteId: envio.cliente_id, choferId: envio.chofer_id, envioCodigo: envio.codigo, motivo, estabaPago, reembolsado },
        });
        await cliente.query('COMMIT');

        return res.json({ exito: true, estado: 'cancelado', reembolso: reembolso.estado, mensaje: mensajeCancelacion(estabaPago, reembolsado) });
    } catch (e) {
        await cliente.query('ROLLBACK').catch(() => {});
        registrarError(e, 'No se pudo cancelar el envío desde el panel');
        return res.status(500).json({ exito: false, error: 'No se pudo cancelar el envío.' });
    } finally {
        cliente.release();
    }
});

rutasAdministracion.post('/:codigo/archivar', autenticar, exigirPermiso('envios.archivar'), async (req, res) => {
    const envio = await buscarEnvioPorCodigo(req.params.codigo);
    if (!envio) return res.status(404).json({ exito: false, error: 'Envío no encontrado.' });
    if (envio.archivado_en) {
        return res.status(409).json({ exito: false, error: 'Este envío ya estaba archivado.' });
    }

    const motivo = (req.body?.motivo || '').toString().trim().slice(0, 200) || null;
    const quiereReembolsar = req.body?.reembolsar !== false;

    const cliente = await pool.connect();
    try {
        await cliente.query('BEGIN');

        let reembolso = { estado: 'sin_pago' };
        if (quiereReembolsar) {
            reembolso = await reembolsarPagoDelEnvio(cliente, envio.id, { actorId: req.usuario.id, accion: 'archivo' });
            if (reembolso.estado === 'reintentar') {
                await cliente.query('ROLLBACK');
                return res.status(502).json({
                    exito: false,
                    error: 'No pudimos contactar a la pasarela para devolver el importe. El envío no se archivó.',
                    motivo: reembolso.motivo,
                });
            }
        }

        const devuelto = reembolso.estado === 'reembolsado';

        await cliente.query(
            `UPDATE envios
             SET archivado_en = now(),
                 archivado_por = $2,
                 archivado_motivo = $3,
                 estado = CASE WHEN estado = 'entregado' THEN estado ELSE 'cancelado' END,
                 estado_pago = CASE WHEN $4 THEN 'reembolsado' ELSE estado_pago END,
                 actualizado_en = now()
             WHERE id = $1`,
            [envio.id, req.usuario.id, motivo, devuelto]
        );

        await cliente.query(
            `INSERT INTO envio_eventos (envio_id, tipo, titulo, detalle) VALUES ($1, 'cancelado', $2, $3)`,
            [
                envio.id,
                'Envío archivado por un administrador',
                [motivo, devuelto ? 'Se devolvió el importe.' : null].filter(Boolean).join(' ') || null,
            ]
        );

        await cliente.query('COMMIT');
        return res.json({
            exito: true,
            reembolso: reembolso.estado,
            mensaje: quiereReembolsar ? MENSAJE_REEMBOLSO[reembolso.estado] : 'Envío archivado sin devolución.',
        });
    } catch (e) {
        await cliente.query('ROLLBACK');
        registrarError(e, 'No se pudo archivar el envío');
        return res.status(500).json({ exito: false, error: 'No se pudo archivar el envío.' });
    } finally {
        cliente.release();
    }
});

rutasAdministracion.post('/:codigo/desarchivar', autenticar, exigirPermiso('envios.archivar'), async (req, res) => {
    const { rowCount } = await consultar(
        `UPDATE envios SET archivado_en = NULL, archivado_por = NULL, archivado_motivo = NULL,
                actualizado_en = now()
         WHERE codigo = $1 AND archivado_en IS NOT NULL`,
        [req.params.codigo]
    );
    if (rowCount === 0) {
        return res.status(404).json({ exito: false, error: 'No hay un envío archivado con ese código.' });
    }
    return res.json({ exito: true, mensaje: 'Envío restaurado. Seguí revisando su estado.' });
});
