// Liquidaciones a los choferes (pendiente #22).
//
// 1. Al entregarse un envío se registra lo que le corresponde al chofer: el
//    pago calculado al aceptar el viaje (la tarifa menos la comisión de
//    Logitrak). Queda disponible PAGO_CHOFER_ESPERA_HORAS después de la entrega
//    (por defecto 72, el plazo de reclamo de los términos).
// 2. El trabajo `pagar-choferes` transfiere las disponibles a la cuenta que el
//    chofer cargó, con el proveedor de PAGOS_CHOFERES_PROVEEDOR. Sin proveedor
//    ("manual", el valor por defecto) no transfiere nada: el admin las ve en
//    el panel, transfiere desde el banco y las marca como pagadas.
//
// Para sumar un proveedor real (un banco o una fintech con API de
// transferencias a CBU/CVU) alcanza con agregarlo a PROVEEDORES con la misma
// forma que `simulado`: transferir({ codigo, monto, cbuCvu, cuit, titular }) →
// { referencia }, usando `codigo` como clave de idempotencia.
import { randomBytes } from 'node:crypto';
import { log, registrarError } from '../../observabilidad/logger.js';

const MAX_INTENTOS = 5;

export function configuracionPagos(env = process.env) {
    const horas = Number.parseInt(env.PAGO_CHOFER_ESPERA_HORAS ?? '', 10);
    const pedido = (env.PAGOS_CHOFERES_PROVEEDOR ?? '').trim().toLowerCase() || 'manual';
    const enProduccion = env.ENTORNO === 'produccion' || env.RENDER === 'true' || env.NODE_ENV === 'production';
    // El simulado no mueve plata: nunca en producción, aunque se lo pida.
    const proveedor = pedido === 'simulado' && enProduccion ? 'manual' : pedido;
    return {
        esperaHoras: Number.isInteger(horas) && horas >= 0 ? horas : 72,
        proveedor: PROVEEDORES[proveedor] ? proveedor : 'manual',
    };
}

export const PROVEEDORES = {
    manual: null,
    // Para pruebas y desarrollo: responde como si hubiera transferido.
    simulado: {
        transferir: async ({ codigo, monto }) => {
            if (!Number.isFinite(monto) || monto <= 0) throw new Error('Monto inválido');
            return { referencia: `SIM-${codigo}-${randomBytes(3).toString('hex')}` };
        },
    },
};

// Registra las liquidaciones de los envíos entregados que todavía no tienen
// una. Es idempotente: se puede correr al entregar y también en el barrido.
export async function generarLiquidaciones(db, { env = process.env } = {}) {
    const { esperaHoras } = configuracionPagos(env);
    const r = await db.query(
        `INSERT INTO liquidaciones_chofer (chofer_id, asignacion_id, envio_id, tarifa, monto, comision, disponible_en)
         SELECT a.chofer_id, a.id, e.id, COALESCE(a.tarifa, 0), COALESCE(a.pago_chofer, 0),
                COALESCE(a.tarifa, 0) - COALESCE(a.pago_chofer, 0),
                COALESCE(e.entregado_en, now()) + make_interval(hours => $1::int)
         FROM asignaciones a
         JOIN envios e ON e.id = a.envio_id
         WHERE a.estado = 'completada' AND e.estado = 'entregado'
           AND NOT EXISTS (SELECT 1 FROM liquidaciones_chofer l WHERE l.asignacion_id = a.id)
         ON CONFLICT (asignacion_id) DO NOTHING`,
        [esperaHoras]
    );
    if (r.rowCount) log().info({ nuevas: r.rowCount }, 'Liquidaciones a choferes registradas');
    return r.rowCount;
}

// Disponibles para transferir: con cuenta de cobro cargada y sin un reclamo
// abierto por ese envío (lo resuelve soporte antes de pagar). Las que quedaron
// "en proceso" más de una hora (una caída a mitad de camino) se reintentan:
// el proveedor recibe el mismo código y no paga dos veces.
export async function liquidacionesParaPagar(db) {
    const { rows } = await db.query(
        `SELECT l.id FROM liquidaciones_chofer l
         JOIN cuentas_cobro_chofer c ON c.chofer_id = l.chofer_id
         WHERE l.disponible_en <= now() AND l.monto > 0
           AND NOT EXISTS (
               SELECT 1 FROM soporte_tickets t
               WHERE t.envio_id = l.envio_id AND t.estado IN ('bot', 'escalado')
                 AND t.categoria IN ('envio_danado', 'envio_demorado', 'problema_pago')
           )
           AND (l.estado = 'pendiente'
                OR (l.estado = 'fallida' AND l.intentos < $1)
                OR (l.estado = 'en_proceso' AND l.creado_en < now() - interval '1 hour'))
         ORDER BY l.disponible_en
         LIMIT 100`,
        [MAX_INTENTOS]
    );
    return rows.map((r) => r.id);
}

// Las que el trabajo `pagar-chofer` tiene que transferir. Con el proveedor
// "manual" no hay nada que encolar: el trabajo no transferiría y el barrido
// las volvería a encolar cada 10 minutos sin cambiarles el estado.
export async function liquidacionesParaTransferir(db, { env = process.env } = {}) {
    if (!PROVEEDORES[configuracionPagos(env).proveedor]) return [];
    return liquidacionesParaPagar(db);
}

export async function pagarLiquidacion(pool, id, { env = process.env, proveedores = PROVEEDORES } = {}) {
    const { proveedor: nombre } = configuracionPagos(env);
    const proveedor = proveedores[nombre];
    if (!proveedor) return 'manual';

    const cliente = await pool.connect();
    let fila;
    try {
        await cliente.query('BEGIN');
        fila = (await cliente.query(
            `SELECT l.*, c.titular, c.cuit, c.cbu_cvu AS cuenta
             FROM liquidaciones_chofer l
             JOIN cuentas_cobro_chofer c ON c.chofer_id = l.chofer_id
             WHERE l.id = $1 AND l.estado IN ('pendiente', 'fallida', 'en_proceso')
             FOR UPDATE OF l SKIP LOCKED`,
            [id]
        )).rows[0];
        if (!fila) {
            await cliente.query('ROLLBACK');
            return 'omitida';
        }
        await cliente.query(
            `UPDATE liquidaciones_chofer
             SET estado = 'en_proceso', intentos = intentos + 1, proveedor = $2, cbu_cvu = $3, error = NULL
             WHERE id = $1`,
            [id, nombre, fila.cuenta]
        );
        await cliente.query('COMMIT');
    } catch (e) {
        await cliente.query('ROLLBACK').catch(() => undefined);
        throw e;
    } finally {
        cliente.release();
    }

    try {
        const { referencia } = await proveedor.transferir({
            codigo: fila.codigo,
            monto: Number(fila.monto),
            cbuCvu: fila.cuenta,
            cuit: fila.cuit,
            titular: fila.titular,
        });
        await pool.query(
            `UPDATE liquidaciones_chofer SET estado = 'pagada', referencia = $2, pagado_en = now() WHERE id = $1`,
            [id, String(referencia).slice(0, 120)]
        );
        return 'pagada';
    } catch (e) {
        registrarError(e, 'No se pudo transferir la liquidación al chofer', { liquidacion: fila.codigo });
        await pool.query(`UPDATE liquidaciones_chofer SET estado = 'fallida', error = $2 WHERE id = $1`, [
            id,
            String(e?.message ?? e).slice(0, 300),
        ]);
        return 'fallida';
    }
}

// El admin transfirió a mano desde el banco y lo registra.
export async function marcarPagadaAMano(db, codigo, { adminId, referencia }) {
    const { rows } = await db.query(
        `WITH cambio AS (UPDATE liquidaciones_chofer l
         SET estado = 'pagada', proveedor = 'manual', referencia = $3, pagado_en = now(), pagado_por = $2,
             cbu_cvu = COALESCE(l.cbu_cvu, (SELECT c.cbu_cvu FROM cuentas_cobro_chofer c WHERE c.chofer_id = l.chofer_id)),
             error = NULL
         WHERE l.codigo = $1 AND l.estado IN ('pendiente', 'fallida')
         RETURNING l.codigo, l.monto, l.pagado_por)
         INSERT INTO auditoria_financiera (actor_id, accion, codigo, resultado, monto, moneda)
         SELECT pagado_por, 'pago_chofer', codigo, 'pagada', monto, 'ARS' FROM cambio RETURNING codigo`,
        [codigo, adminId, referencia]
    );
    return rows.length > 0;
}

// El admin anula una liquidación que no corresponde pagar. Solo las que no se
// pagaron ni se están transfiriendo.
export async function anularLiquidacion(db, codigo, { adminId, motivo }) {
    const { rows } = await db.query(
        `WITH cambio AS (UPDATE liquidaciones_chofer
         SET estado = 'anulada', motivo_anulacion = $3, anulada_en = now(), anulada_por = $2, error = NULL
         WHERE codigo = $1 AND estado IN ('pendiente', 'fallida')
         RETURNING codigo, monto, anulada_por)
         INSERT INTO auditoria_financiera (actor_id, accion, codigo, resultado, monto, moneda)
         SELECT anulada_por, 'anulacion_chofer', codigo, 'anulada', monto, 'ARS' FROM cambio RETURNING codigo`,
        [codigo, adminId, motivo]
    );
    return rows.length > 0;
}
