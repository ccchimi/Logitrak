// Cobros de los choferes: su cuenta bancaria y lo que Logitrak les liquida por
// cada viaje entregado (servicios/pagos/liquidaciones.js).
import { Router } from 'express';
import { z } from 'zod';
import { consultar, pool } from '../db/pool.js';
import { autenticar, exigirRol } from '../middleware/auth.js';
import { exigirPermiso } from '../middleware/permisos.js';
import { validarRequest } from '../middleware/validar.js';
import { cbuValido, cuitValido, esCvu, normalizarDigitos, ultimos } from '../servicios/pagos/datosBancarios.js';
import { anularLiquidacion, configuracionPagos, marcarPagadaAMano } from '../servicios/pagos/liquidaciones.js';

export const rutasCobros = Router();

const num = (v) => (v === null || v === undefined ? null : Number(v));

const cuentaCobro = z.object({
    titular: z
        .string({ error: 'Ingresá el nombre del titular de la cuenta.' })
        .trim()
        .min(3, 'Ingresá el nombre del titular de la cuenta.')
        .max(120, 'El titular no puede superar los 120 caracteres.'),
    cuit: z
        .string({ error: 'Ingresá tu CUIT o CUIL.' })
        .transform(normalizarDigitos)
        .refine(cuitValido, 'El CUIT o CUIL no es válido: revisá los 11 números.'),
    cbuCvu: z
        .string({ error: 'Ingresá el CBU o CVU.' })
        .transform(normalizarDigitos)
        .refine(cbuValido, 'El CBU o CVU no es válido: tiene que tener 22 números.'),
});

const pagoManual = z.object({
    referencia: z
        .string({ error: 'Ingresá el número de operación de la transferencia.' })
        .trim()
        .min(3, 'Ingresá el número de operación de la transferencia.')
        .max(120, 'La referencia no puede superar los 120 caracteres.'),
});

const anulacion = z.object({
    motivo: z
        .string({ error: 'Contá por qué se anula la liquidación.' })
        .trim()
        .min(5, 'Contá por qué se anula la liquidación (al menos 5 caracteres).')
        .max(200, 'El motivo no puede superar los 200 caracteres.'),
});

const codigoLiquidacion = z.object({ codigo: z.string().regex(/^LIQ-\d{4}-\d{6}$/, 'Código inválido.') });
const filtroEstado = z.object({
    estado: z.enum(['por_pagar', 'pagada', 'anulada', 'todas']).optional(),
});

async function choferDe(usuarioId) {
    return (await consultar('SELECT id, codigo, nombre_completo FROM choferes WHERE usuario_id = $1', [usuarioId])).rows[0];
}

const publicarCuenta = (c) =>
    c
        ? {
              titular: c.titular,
              cuit: c.cuit,
              cbuCvu: c.cbu_cvu,
              tipo: esCvu(c.cbu_cvu) ? 'CVU' : 'CBU',
              actualizadaEn: c.actualizado_en,
          }
        : null;

const publicarLiquidacion = (l) => ({
    codigo: l.codigo,
    envioCodigo: l.envio_codigo ?? null,
    tarifa: num(l.tarifa),
    monto: num(l.monto),
    comision: num(l.comision),
    estado: l.estado,
    disponibleEn: l.disponible_en,
    pagadoEn: l.pagado_en,
    referencia: l.referencia,
    cuenta: l.cbu_cvu ? ultimos(l.cbu_cvu) : null,
    error: l.estado === 'fallida' ? l.error : null,
    motivoAnulacion: l.estado === 'anulada' ? l.motivo_anulacion : null,
    anuladaEn: l.estado === 'anulada' ? l.anulada_en : null,
    creadoEn: l.creado_en,
});

// ── Chofer ─────────────────────────────────────────────────────────────────

rutasCobros.get('/cuenta', autenticar, exigirRol('chofer'), async (req, res) => {
    const chofer = await choferDe(req.usuario.id);
    if (!chofer) return res.status(404).json({ exito: false, error: 'No encontramos tu ficha de chofer.' });
    const cuenta = (await consultar('SELECT * FROM cuentas_cobro_chofer WHERE chofer_id = $1', [chofer.id])).rows[0];
    return res.json({ exito: true, cuenta: publicarCuenta(cuenta) });
});

rutasCobros.put('/cuenta', autenticar, exigirRol('chofer'), validarRequest({ body: cuentaCobro }), async (req, res) => {
    const chofer = await choferDe(req.usuario.id);
    if (!chofer) return res.status(404).json({ exito: false, error: 'No encontramos tu ficha de chofer.' });
    const { titular, cuit, cbuCvu } = req.body;
    const { rows } = await consultar(
        `INSERT INTO cuentas_cobro_chofer (chofer_id, titular, cuit, cbu_cvu)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (chofer_id) DO UPDATE
         SET titular = EXCLUDED.titular, cuit = EXCLUDED.cuit, cbu_cvu = EXCLUDED.cbu_cvu, actualizado_en = now()
         RETURNING *`,
        [chofer.id, titular, cuit, cbuCvu]
    );
    return res.json({ exito: true, cuenta: publicarCuenta(rows[0]), mensaje: 'Guardamos tu cuenta de cobro.' });
});

rutasCobros.get('/liquidaciones', autenticar, exigirRol('chofer'), async (req, res) => {
    const chofer = await choferDe(req.usuario.id);
    if (!chofer) return res.status(404).json({ exito: false, error: 'No encontramos tu ficha de chofer.' });
    const { rows } = await consultar(
        `SELECT l.*, e.codigo AS envio_codigo
         FROM liquidaciones_chofer l LEFT JOIN envios e ON e.id = l.envio_id
         WHERE l.chofer_id = $1
         ORDER BY l.creado_en DESC
         LIMIT 100`,
        [chofer.id]
    );
    const total = (estados) => rows.filter((l) => estados.includes(l.estado)).reduce((s, l) => s + Number(l.monto), 0);
    const { esperaHoras } = configuracionPagos();
    return res.json({
        exito: true,
        liquidaciones: rows.map(publicarLiquidacion),
        totales: { porCobrar: total(['pendiente', 'en_proceso', 'fallida']), cobrado: total(['pagada']) },
        esperaHoras,
    });
});

// ── Admin ──────────────────────────────────────────────────────────────────

rutasCobros.get(
    '/admin/liquidaciones',
    autenticar,
    exigirPermiso('pagos.gestionar'),
    validarRequest({ query: filtroEstado }),
    async (req, res) => {
        const estado = req.query.estado ?? 'por_pagar';
        const condicion = {
            por_pagar: "l.estado IN ('pendiente', 'fallida', 'en_proceso')",
            pagada: "l.estado = 'pagada'",
            anulada: "l.estado = 'anulada'",
            todas: 'TRUE',
        }[estado];
        const { rows } = await consultar(
            `SELECT l.*, e.codigo AS envio_codigo, ch.codigo AS chofer_codigo, ch.nombre_completo AS chofer_nombre,
                    c.titular, c.cuit, c.cbu_cvu AS cuenta_actual
             FROM liquidaciones_chofer l
             JOIN choferes ch ON ch.id = l.chofer_id
             LEFT JOIN envios e ON e.id = l.envio_id
             LEFT JOIN cuentas_cobro_chofer c ON c.chofer_id = l.chofer_id
             WHERE ${condicion}
             ORDER BY l.disponible_en
             LIMIT 300`
        );
        const { proveedor } = configuracionPagos();
        return res.json({
            exito: true,
            proveedor,
            liquidaciones: rows.map((l) => ({
                ...publicarLiquidacion(l),
                choferCodigo: l.chofer_codigo,
                choferNombre: l.chofer_nombre,
                // El admin necesita la cuenta completa para transferir a mano.
                cuentaCobro: l.cuenta_actual
                    ? { titular: l.titular, cuit: l.cuit, cbuCvu: l.cuenta_actual, tipo: esCvu(l.cuenta_actual) ? 'CVU' : 'CBU' }
                    : null,
                disponible: new Date(l.disponible_en) <= new Date(),
            })),
        });
    }
);

rutasCobros.post(
    '/admin/liquidaciones/:codigo/pagada',
    autenticar,
    exigirPermiso('pagos.gestionar'),
    validarRequest({ params: codigoLiquidacion, body: pagoManual }),
    async (req, res) => {
        const ok = await marcarPagadaAMano(pool, req.params.codigo, {
            adminId: req.usuario.id,
            referencia: req.body.referencia,
        });
        if (!ok) return res.status(409).json({ exito: false, error: 'La liquidación no existe o ya estaba pagada.' });
        return res.json({ exito: true });
    }
);

rutasCobros.post(
    '/admin/liquidaciones/:codigo/anular',
    autenticar,
    exigirPermiso('pagos.gestionar'),
    validarRequest({ params: codigoLiquidacion, body: anulacion }),
    async (req, res) => {
        const ok = await anularLiquidacion(pool, req.params.codigo, {
            adminId: req.usuario.id,
            motivo: req.body.motivo,
        });
        if (!ok) {
            return res.status(409).json({ exito: false, error: 'La liquidación no existe, ya se pagó o se está transfiriendo.' });
        }
        return res.json({ exito: true });
    }
);
