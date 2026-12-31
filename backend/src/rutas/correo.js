import { Router } from 'express';
import { confirmarCambio } from '../servicios/cambioCorreo.js';
import { z } from 'zod';
import { pool, consultar } from '../db/pool.js';
import { autenticar } from '../middleware/auth.js';
import { crearLimiteLogin } from '../middleware/limites.js';
import { validarRequest } from '../middleware/validar.js';
import { contrasenaNueva } from '../esquemas/auth.js';
import { configuracionCorreo, enviarEnlace, huella } from '../servicios/correoAcceso.js';
import bcrypt from '../servicios/contrasenas.js';
import { revocarSesionesDeUsuario } from '../servicios/sesiones.js';
import { registrarError } from '../observabilidad/logger.js';

export const rutasCorreo = Router();
const solicitud = z.object({ usuario: z.string().trim().min(1).max(50).toLowerCase() }).strict();
const token = z.string().regex(/^[0-9a-f]{64}$/);
const confirmar = z.discriminatedUnion('tipo', [
    z.object({ tipo: z.literal('cambiar'), token, contrasenaActual: z.string().min(1).max(128) }).strict(),
    z.object({ tipo: z.literal('verificar'), token, contrasenaActual: z.string().min(1).max(128) }).strict(),
    z.object({ tipo: z.literal('recuperar'), token, nueva: contrasenaNueva, confirmacion: z.string().max(128) }).strict(),
]);
const invalido = { exito: false, error: 'El enlace venció, ya se usó o los datos no coinciden. Solicitá uno nuevo.' };

rutasCorreo.use(crearLimiteLogin(), (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.locals.correo = configuracionCorreo();
    if (!res.locals.correo) return res.status(503).json({ exito: false, error: 'El correo automático no está disponible. Podés pedir ayuda a soporte.' });
    next();
});

rutasCorreo.post('/verificar', autenticar, async (req, res) => {
    const { rows } = await consultar(
        'SELECT correo_verificado_en, email FROM usuarios WHERE id = $1 AND eliminado_en IS NULL', [req.usuario.id]
    );
    if (!rows[0]?.email) return res.status(400).json({ exito: false, error: 'Guardá tu correo en el perfil antes de verificarlo.' });
    if (rows[0].correo_verificado_en) return res.json({ exito: true, mensaje: 'Tu correo ya está verificado.' });
    const enviado = await enviarEnlace(res.locals.correo, 'verificar', req.usuario.id);
    if (!enviado) return res.status(409).json({ exito: false, error: 'Esperá un minuto antes de volver a pedir la verificación. Si persiste, consultá a soporte.' });
    return res.json({ exito: true, mensaje: 'Revisá tu correo y confirmá el enlace dentro de 15 minutos.' });
});

rutasCorreo.post('/recuperar', validarRequest({ body: solicitud }), (req, res) => {
    // La respuesta pública no depende de la cuenta ni de la latencia del proveedor.
    res.status(202).json({ exito: true, mensaje: 'Si tu cuenta admite recuperación y tiene correo verificado, recibirás un enlace válido por 15 minutos. Si no llega, usá el formulario de soporte.' });
    void enviarEnlace(res.locals.correo, 'recuperar', req.body.usuario)
        .catch(() => registrarError(new Error('Falló la entrega del enlace'), 'Recuperación por correo'));
});

async function aplicarCambio(db, fila, datos) {
    if (datos.tipo === 'verificar') {
        if (!await bcrypt.compare(datos.contrasenaActual, fila.contrasena_hash)) return false;
        await db.query(`UPDATE usuarios SET correo_verificado_en = now(), enlace_hash = NULL,
            enlace_tipo = NULL, enlace_vence_en = NULL WHERE id = $1`, [fila.id]);
    } else {
        if (!fila.correo_verificado_en) return false;
        const hash = await bcrypt.hash(datos.nueva, 10);
        await db.query('UPDATE usuarios SET contrasena_hash = $2 WHERE id = $1', [fila.id, hash]);
        await revocarSesionesDeUsuario(db, fila.id, 'cambio_clave');
    }
    return true;
}

rutasCorreo.post('/confirmar', validarRequest({ body: confirmar }), async (req, res) => {
    const datos = req.body;
    if (datos.tipo === 'recuperar' && (datos.nueva !== datos.confirmacion || Buffer.byteLength(datos.nueva) > 72)) {
        return res.status(400).json({ exito: false, error: 'Las contraseñas deben coincidir y ocupar hasta 72 bytes.' });
    }
    const db = await pool.connect();
    try {
        await db.query('BEGIN');
        if (datos.tipo === 'cambiar') {
            const aplicado = await confirmarCambio(db, datos);
            await db.query(aplicado ? 'COMMIT' : 'ROLLBACK');
            if (!aplicado) return res.status(400).json(invalido);
            return res.json({ exito: true, mensaje: 'Correo actualizado y verificado. Volvé a abrir tu perfil para ver el cambio.' });
        }
        const { rows } = await db.query(
            `SELECT id, contrasena_hash, correo_verificado_en FROM usuarios
             WHERE enlace_hash = $1 AND enlace_tipo = $2 AND enlace_vence_en > now()
               AND eliminado_en IS NULL AND rol IN ('cliente','chofer')
               AND totp_activado_en IS NULL AND contrasena_temporal_vence_en IS NULL FOR UPDATE`,
            [huella(datos.token), datos.tipo]
        );
        if (!rows.length || !await aplicarCambio(db, rows[0], datos)) {
            await db.query('ROLLBACK');
            return res.status(400).json(invalido);
        }
        await db.query('COMMIT');
        return res.json({ exito: true, mensaje: datos.tipo === 'verificar'
            ? 'Correo verificado. Ya podés cerrar esta ventana.' : 'Contraseña actualizada. Ingresá con tu nueva contraseña.' });
    } catch (e) {
        await db.query('ROLLBACK');
        throw e;
    } finally {
        db.release();
    }
});
