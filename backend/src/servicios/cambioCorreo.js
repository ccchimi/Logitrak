import { randomBytes } from 'node:crypto';
import bcrypt from './contrasenas.js';
import { configuracionCorreo, entregarEnlace, huella } from './correoAcceso.js';

export async function ocupado(db, email, id) {
    await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', [email]);
    const r = await db.query(
        `SELECT 1 FROM usuarios WHERE lower(email) = $1 AND id <> $2 AND eliminado_en IS NULL
         UNION ALL SELECT 1 FROM choferes WHERE lower(email) = $1 AND usuario_id <> $2 LIMIT 1`,
        [email, id]
    );
    return r.rowCount > 0;
}

export async function solicitarCambio(db, id, destino, res) {
    const config = configuracionCorreo();
    if (!config) {
        await db.query('ROLLBACK');
        return res.status(503).json({ exito: false, error: 'No está disponible el envío de confirmaciones. Conservamos tu correo anterior.' });
    }
    const token = randomBytes(32).toString('hex');
    const r = await db.query(
        `INSERT INTO cambios_correo (usuario_id, destino, huella, vence_en)
         VALUES ($1, $2, $3, now() + interval '15 minutes')
         ON CONFLICT (usuario_id) DO UPDATE SET destino = EXCLUDED.destino,
            huella = EXCLUDED.huella, vence_en = EXCLUDED.vence_en
         WHERE cambios_correo.vence_en <= now() + interval '14 minutes'`,
        [id, destino, huella(token)]
    );
    await db.query('COMMIT');
    if (!r.rowCount) return res.status(429).json({ exito: false, error: 'Esperá un minuto antes de pedir otro enlace.' });
    const ok = await entregarEnlace(config, 'cambiar', token, destino, 'Confirmá tu nueva dirección');
    if (!ok) {
        await db.query('DELETE FROM cambios_correo WHERE huella = $1', [huella(token)]);
        return res.status(502).json({ exito: false, error: 'No pudimos enviar el enlace. Tu correo sigue igual.' });
    }
    return res.status(202).json({ exito: true, pendiente: true });
}

// La transacción de confirmación bloquea primero al usuario, igual que al solicitar.
export async function confirmarCambio(db, datos) {
    const hash = huella(datos.token);
    const { rows } = await db.query(
        `SELECT id, contrasena_hash FROM usuarios WHERE eliminado_en IS NULL
         AND id = (SELECT usuario_id FROM cambios_correo WHERE huella = $1 AND vence_en > now())
         FOR UPDATE`, [hash]
    );
    const usuario = rows[0];
    if (!usuario || !await bcrypt.compare(datos.contrasenaActual, usuario.contrasena_hash)) return false;
    const pendiente = await db.query(
        'SELECT destino FROM cambios_correo WHERE usuario_id = $1 AND huella = $2 AND vence_en > clock_timestamp() FOR UPDATE',
        [usuario.id, hash]
    );
    const destino = pendiente.rows[0]?.destino;
    if (!destino || await ocupado(db, destino, usuario.id)) return false;
    await db.query('UPDATE usuarios SET email = $2 WHERE id = $1', [usuario.id, destino]);
    await db.query('UPDATE choferes SET email = $2 WHERE usuario_id = $1', [usuario.id, destino]);
    // El trigger de cambio de dirección invalida la verificación previa y los enlaces.
    await db.query('UPDATE usuarios SET correo_verificado_en = now() WHERE id = $1', [usuario.id]);
    await db.query('DELETE FROM cambios_correo WHERE usuario_id = $1', [usuario.id]);
    return true;
}
