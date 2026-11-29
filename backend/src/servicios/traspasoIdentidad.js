// Escaneo del DNI desde el teléfono (pendiente #3). La computadora crea un
// traspaso con un código de un solo uso; el teléfono lo abre, hace el escaneo y
// manda el resultado; la computadora lo retira una sola vez y sigue con la
// postulación. Del código solo se guarda el hash: quien lee la base no puede
// usarlo. El resultado, con las fotos, se borra al retirarlo o al vencer.
import { createHash, randomBytes } from 'node:crypto';

export const MINUTOS_TRASPASO = 15;
/** Cuánto se guarda un traspaso vencido o terminado antes de borrarlo. */
const HORAS_HISTORIAL = 24;

/** Enlace que abre el teléfono: la misma Web App con el código en la dirección. */
export function enlaceDeTraspaso(urlBase, token) {
    const url = new URL(urlBase);
    url.search = '';
    url.hash = '';
    url.searchParams.set('escanear', token);
    return url.toString();
}

const hash = (token) => createHash('sha256').update(String(token)).digest('hex');
const ACTIVOS = "('pendiente', 'abierto')";

/** Borra el resultado de los traspasos vencidos y los traspasos viejos. */
export async function limpiarTraspasos(db) {
    await db.query(
        `DELETE FROM traspasos_identidad_resultado r USING traspasos_identidad t
         WHERE r.traspaso_id = t.id AND t.expira_en < now()`
    );
    const viejos = await db.query(
        `DELETE FROM traspasos_identidad WHERE expira_en < now() - make_interval(hours => $1::int)`,
        [HORAS_HISTORIAL]
    );
    return viejos.rowCount;
}

/** Crea un traspaso y cancela los que el usuario tenga abiertos. */
export async function crearTraspaso(db, usuarioId, { nombreCompleto, dni }, ahora = new Date()) {
    await limpiarTraspasos(db);
    const anteriores = await db.query(
        `UPDATE traspasos_identidad SET estado = 'cancelado', actualizado_en = now()
         WHERE usuario_id = $1 AND estado IN ${ACTIVOS} RETURNING id`,
        [usuarioId]
    );
    if (anteriores.rowCount) {
        await db.query('DELETE FROM traspasos_identidad_resultado WHERE traspaso_id = ANY($1)', [anteriores.rows.map((r) => r.id)]);
    }

    const token = randomBytes(32).toString('base64url');
    const expiraEn = new Date(ahora.getTime() + MINUTOS_TRASPASO * 60_000);
    const { rows } = await db.query(
        `INSERT INTO traspasos_identidad (usuario_id, token_hash, nombre_completo, dni, expira_en)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [usuarioId, hash(token), nombreCompleto, dni, expiraEn]
    );
    return { id: Number(rows[0].id), token, expiraEn };
}

/**
 * Lo que necesita el teléfono para escanear (nombre y DNI, para compararlos con
 * el código del DNI). Marca el traspaso como abierto, para que la computadora
 * muestre "Seguí en el teléfono". Null si el código no sirve.
 */
export async function abrirTraspaso(db, token) {
    const { rows } = await db.query(
        `UPDATE traspasos_identidad SET estado = 'abierto', actualizado_en = now()
         WHERE token_hash = $1 AND estado IN ${ACTIVOS} AND expira_en > now()
         RETURNING nombre_completo, dni, expira_en`,
        [hash(token)]
    );
    const t = rows[0];
    return t ? { nombreCompleto: t.nombre_completo, dni: t.dni, expiraEn: t.expira_en } : null;
}

/** Guarda el resultado que manda el teléfono. False si el código no sirve. */
export async function completarTraspaso(db, token, resultado) {
    const { rows } = await db.query(
        `UPDATE traspasos_identidad SET estado = 'completado', actualizado_en = now()
         WHERE token_hash = $1 AND estado IN ${ACTIVOS} AND expira_en > now()
         RETURNING id`,
        [hash(token)]
    );
    if (!rows[0]) return false;
    await db.query(
        `INSERT INTO traspasos_identidad_resultado (traspaso_id, datos) VALUES ($1, $2)
         ON CONFLICT (traspaso_id) DO UPDATE SET datos = EXCLUDED.datos`,
        [rows[0].id, resultado]
    );
    return true;
}

/**
 * Estado del traspaso para la computadora. Cuando está completado, devuelve el
 * resultado una sola vez: lo marca como usado y borra las fotos de la base.
 */
export async function consultarTraspaso(db, usuarioId, id) {
    const { rows } = await db.query(
        `UPDATE traspasos_identidad SET estado = 'usado', actualizado_en = now()
         WHERE id = $1 AND usuario_id = $2 AND estado = 'completado' AND expira_en > now()
         RETURNING id`,
        [id, usuarioId]
    );
    if (rows[0]) {
        const r = await db.query('DELETE FROM traspasos_identidad_resultado WHERE traspaso_id = $1 RETURNING datos', [id]);
        return { estado: 'completado', resultado: r.rows[0]?.datos ?? null };
    }

    const t = (
        await db.query('SELECT estado, expira_en FROM traspasos_identidad WHERE id = $1 AND usuario_id = $2', [id, usuarioId])
    ).rows[0];
    if (!t) return null;
    const vencido = new Date(t.expira_en) <= new Date() && ['pendiente', 'abierto', 'completado'].includes(t.estado);
    return { estado: vencido ? 'vencido' : t.estado, expiraEn: t.expira_en };
}

export async function cancelarTraspaso(db, usuarioId, id) {
    const { rowCount } = await db.query(
        `UPDATE traspasos_identidad SET estado = 'cancelado', actualizado_en = now()
         WHERE id = $1 AND usuario_id = $2 AND estado IN ('pendiente', 'abierto', 'completado')`,
        [id, usuarioId]
    );
    await db.query('DELETE FROM traspasos_identidad_resultado WHERE traspaso_id = $1', [id]);
    return rowCount > 0;
}
