import { createHash, randomBytes } from 'node:crypto';
import { consultar } from '../db/pool.js';

export const huella = token => createHash('sha256').update(token).digest('hex');

export function configuracionCorreo(env = process.env) {
    const { RESEND_API_KEY: clave, CORREO_REMITENTE: remitente, URL_WEB_ACCESO: web } = env;
    if (!clave || !remitente || !URL.canParse(web)) return null;
    const url = new URL(web);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return null;
    return { clave, remitente, web: url.href };
}

export async function enviarEnlace(config, tipo, identidad) {
    const token = randomBytes(32).toString('hex');
    const verificar = tipo === 'verificar';
    const filtro = verificar ? 'id = $3 AND correo_verificado_en IS NULL'
        : 'usuario = $3 AND correo_verificado_en IS NOT NULL';
    const { rows } = await consultar(
        `UPDATE usuarios SET enlace_hash = $1, enlace_tipo = $2, enlace_vence_en = now() + interval '15 minutes'
         WHERE ${filtro} AND eliminado_en IS NULL AND rol IN ('cliente','chofer')
           AND totp_activado_en IS NULL AND contrasena_temporal_vence_en IS NULL
           AND email IS NOT NULL AND email <> ''
           AND (enlace_vence_en IS NULL OR enlace_vence_en <= now() + interval '14 minutes')
         RETURNING email`, [huella(token), tipo, identidad]
    );
    if (!rows.length) return false;
    const asunto = verificar ? 'Verificá tu correo' : 'Recuperá tu contraseña';
    if (await entregarEnlace(config, tipo, token, rows[0].email, asunto)) return true;
    await consultar('UPDATE usuarios SET enlace_hash = NULL, enlace_tipo = NULL, enlace_vence_en = NULL WHERE enlace_hash = $1', [huella(token)]);
    throw new Error('No se pudo entregar el correo de acceso.');
}

export async function entregarEnlace(config, tipo, token, destino, asunto) {
    const enlace = config.web + '#' + tipo + '=' + token;
    try {
        const r = await fetch('https://api.resend.com/emails', {
            method: 'POST', signal: AbortSignal.timeout(8000),
            headers: { Authorization: 'Bearer ' + config.clave, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                from: config.remitente, to: [destino], subject: asunto + ' en Logitrak',
                text: asunto + ' en Logitrak. Abrí este enlace dentro de los próximos 15 minutos:\n\n'
                    + enlace + '\n\nSolo sirve una vez. Si no hiciste el pedido, ignorá este mensaje. No compartas el enlace.',
            }),
        });
        if (r.ok) return true;
    } catch {
        // No registrar el enlace, el destinatario ni los encabezados del proveedor.
    }
    return false;
}
