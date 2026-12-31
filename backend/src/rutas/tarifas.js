import { Router } from 'express';
import { z } from 'zod';
import { consultar } from '../db/pool.js';
import { autenticar } from '../middleware/auth.js';
import { exigirPermiso } from '../middleware/permisos.js';
import { validarRequest } from '../middleware/validar.js';

const minimo = z.number().int().min(0).max(100000000).multipleOf(50);
export const cambioTarifario = z.object({
    version: z.number().int().min(0).max(2147483646),
    minimos: z.object({ moto: minimo, utilitario: minimo, furgon: minimo, camion: minimo }).strict(),
    porcentajeChofer: z.number().positive().max(100).multipleOf(0.01),
    motivo: z.string().trim().min(5).max(200),
}).strict();

const inicial = {
    version: 0, porcentajeChofer: 78,
    minimos: { moto: 0, utilitario: 0, furgon: 0, camion: 0 },
};
const columnas = `version, minimos, porcentaje_chofer::float8 AS "porcentajeChofer",
    motivo, autor, creado_en AS "creadoEn"`;

export async function tarifarioActual() {
    const { rows } = await consultar('SELECT version, minimos, porcentaje_chofer::float8 AS "porcentajeChofer" FROM tarifarios ORDER BY version DESC LIMIT 1');
    return rows[0] ?? inicial;
}

export const rutasTarifas = Router();
rutasTarifas.use(autenticar, exigirPermiso('pagos.gestionar'));
rutasTarifas.get('/', async (_req, res) => {
    const { rows } = await consultar(`SELECT ${columnas} FROM tarifarios ORDER BY version DESC LIMIT 20`);
    res.json({ exito: true, actual: rows[0] ?? inicial, historial: rows });
});

rutasTarifas.post('/', validarRequest({ body: cambioTarifario }), async (req, res) => {
    const { version, minimos, porcentajeChofer, motivo } = req.body;
    // La clave primaria también resuelve dos publicaciones simultáneas de la misma versión.
    const { rows } = await consultar(
        `WITH nuevo AS (INSERT INTO tarifarios (version, minimos, porcentaje_chofer, motivo, autor)
         SELECT $1::integer + 1, $2::jsonb, $3, $4, $5
         WHERE $1 = COALESCE((SELECT MAX(version) FROM tarifarios), 0)
         ON CONFLICT (version) DO NOTHING RETURNING *),
         registro AS (
             INSERT INTO auditoria_financiera (actor_id, accion, codigo, resultado, porcentaje_chofer)
             SELECT autor, 'tarifario', version::text, 'publicado', porcentaje_chofer FROM nuevo
         )
         SELECT ${columnas} FROM nuevo`,
        [version, JSON.stringify(minimos), porcentajeChofer, motivo, req.usuario.id]
    );
    if (!rows.length) return res.status(409).json({ exito: false, error: 'El tarifario cambió. Recargá antes de volver a publicar.' });
    return res.status(201).json({ exito: true, actual: rows[0] });
});
