import { registrarCambioDobleFactor } from '../outbox/index.js';
import { Router } from 'express';
import bcrypt from '../servicios/contrasenas.js';
import { consultar, pool } from '../db/pool.js';
import { autenticar, firmarToken } from '../middleware/auth.js';
import { limiteLogin, limiteRegistro, limiteRenovacion } from '../middleware/limites.js';
import {
    cerrarSesion,
    crearSesion,
    duracionAccess,
    emitirAccessToken,
    revocarSesionesDeUsuario,
    rotarSesion,
} from '../servicios/sesiones.js';
import { validarRequest } from '../middleware/validar.js';
import * as esquemas from '../esquemas/auth.js';
import { registrarError } from '../observabilidad/logger.js';
import { permisosDe } from '../middleware/permisos.js';
import { consumirCodigo, firmarDesafio, leerDesafio } from '../servicios/dobleFactor.js';
import {
    contrasenaTemporalVencida,
    firmarDesafioCambio,
    leerDesafioCambio,
    registrarPedidoDeRecuperacion,
    sePuedeRecuperar,
} from '../servicios/recuperacion.js';

export const rutasAuth = Router();

function publicar(fila, chofer) {
    return {
        id: fila.id,
        usuario: fila.usuario,
        rol: fila.rol,
        permisos: permisosDe(fila.rol),
        nombreCompleto: fila.nombre_completo,
        chofer: chofer ? { codigo: chofer.codigo } : null,
        dobleFactor: Boolean(fila.totp_activado_en),
        // Qué versión de los términos aceptó (null: ninguna, cuentas previas
        // al 01/12/2026). La app pide aceptar la vigente si no coincide.
        terminosVersion: fila.terminos_version ?? null,
    };
}

async function choferDeFila(fila) {
    if (fila.rol !== 'chofer') return null;
    return (await consultar('SELECT codigo FROM choferes WHERE usuario_id = $1', [fila.id])).rows[0] ?? null;
}

async function abrirSesion(req, res, fila) {
    const chofer = await choferDeFila(fila);
    const respuesta = { exito: true, token: emitirAccessToken(fila), usuario: publicar(fila, chofer) };
    respuesta.refreshToken = await crearSesion(pool, fila.id, req);
    return res.json(respuesta);
}

async function auditar(usuario, exito, motivo, req) {
    try {
        await consultar(
            `INSERT INTO auditoria_accesos (usuario, exito, motivo, ip, user_agent)
             VALUES ($1, $2, $3, $4, $5)`,
            [usuario.slice(0, 20), exito, motivo, req.ip, (req.headers['user-agent'] || '').slice(0, 300)]
        );
    } catch (e) {
        registrarError(e, 'No se pudo auditar el acceso');
    }
}

rutasAuth.post('/login', limiteLogin, validarRequest({ body: esquemas.login }), async (req, res) => {
    const { usuario, contrasena } = req.body;

    const { rows } = await consultar('SELECT * FROM usuarios WHERE usuario = $1', [usuario]);
    const fila = rows[0];
    const coincide = fila && (await bcrypt.compare(contrasena, fila.contrasena_hash));

    if (!coincide) {
        await auditar(usuario, false, 'credenciales inválidas', req);
        return res.status(401).json({ exito: false, error: 'Usuario o contraseña incorrectos.' });
    }

    // Contraseña temporal que generó soporte: vence a las 24 horas y no abre
    // sesión. Devuelve un desafío de 10 minutos para elegir una contraseña nueva.
    if (fila.contrasena_temporal_vence_en) {
        if (contrasenaTemporalVencida(fila)) {
            await auditar(usuario, false, 'contraseña temporal vencida', req);
            return res.status(401).json({
                exito: false,
                codigo: 'temporal_vencida',
                error: 'La contraseña temporal venció. Pedí otra desde "¿Te olvidaste la contraseña?".',
            });
        }
        await auditar(usuario, true, 'contraseña temporal: falta elegir una nueva', req);
        return res.json({
            exito: true,
            requiereCambioDeContrasena: true,
            desafio: firmarDesafioCambio(fila.id),
            usuario: { usuario: fila.usuario, nombreCompleto: fila.nombre_completo },
        });
    }

    // Solo comprobar la contraseña (Mi Perfil antes de un cambio): no abre sesión.
    if (req.get('X-Logitrak-Sesion') === 'verificar') {
        await auditar(usuario, true, 'verificación de contraseña', req);
        return res.json({ exito: true, usuario: publicar(fila, await choferDeFila(fila)) });
    }

    // Con la verificación en dos pasos, la contraseña sola no alcanza: se
    // devuelve un desafío de 5 minutos para mandar con el código.
    if (fila.totp_activado_en) {
        await auditar(usuario, true, 'falta el segundo factor', req);
        return res.json({
            exito: true,
            requiereSegundoFactor: true,
            desafio: firmarDesafio(fila.id),
            usuario: { usuario: fila.usuario, nombreCompleto: fila.nombre_completo },
        });
    }

    await auditar(usuario, true, null, req);
    return abrirSesion(req, res, fila);
});

rutasAuth.post('/login/segundo-factor', limiteLogin, validarRequest({ body: esquemas.segundoFactor }), async (req, res) => {
    const usuarioId = leerDesafio(req.body.desafio);
    if (!usuarioId) {
        return res.status(401).json({ exito: false, codigo: 'desafio_vencido', error: 'Pasaron más de 5 minutos. Volvé a ingresar tu contraseña.' });
    }
    const cliente = await pool.connect();
    let fila;
    let tipo;
    try {
        await cliente.query('BEGIN');
        fila = (await cliente.query('SELECT * FROM usuarios WHERE id = $1 AND eliminado_en IS NULL', [usuarioId])).rows[0] ?? null;
        tipo = fila?.totp_activado_en ? await consumirCodigo(cliente, usuarioId, req.body.codigo) : null;
        if (tipo === 'respaldo') await registrarCambioDobleFactor(cliente, usuarioId, 'acceso_respaldo');
        await cliente.query('COMMIT');
    } catch (e) {
        await cliente.query('ROLLBACK').catch(() => {});
        registrarError(e, 'No se pudo verificar el segundo factor');
        return res.status(500).json({ exito: false, error: 'No se pudo verificar el código. Probá de nuevo.' });
    } finally {
        cliente.release();
    }
    if (!fila) return res.status(401).json({ exito: false, codigo: 'desafio_vencido', error: 'Volvé a ingresar tu contraseña.' });
    if (!tipo) {
        await auditar(fila.usuario, false, 'segundo factor incorrecto', req);
        return res.status(401).json({ exito: false, codigo: 'codigo_incorrecto', error: 'El código no es correcto o ya se usó.' });
    }
    await auditar(fila.usuario, true, tipo === 'respaldo' ? 'segundo factor (código de respaldo)' : 'segundo factor', req);
    return abrirSesion(req, res, fila);
});

rutasAuth.post(
    '/login/cambiar-contrasena',
    limiteLogin,
    validarRequest({ body: esquemas.cambioDeContrasenaTemporal }),
    async (req, res) => {
        const usuarioId = leerDesafioCambio(req.body.desafio);
        const vencido = { exito: false, codigo: 'desafio_vencido', error: 'Pasaron más de 10 minutos. Volvé a ingresar con la contraseña temporal.' };
        if (!usuarioId) return res.status(401).json(vencido);

        const cliente = await pool.connect();
        let fila;
        try {
            await cliente.query('BEGIN');
            fila = (await cliente.query(
                'SELECT * FROM usuarios WHERE id = $1 AND eliminado_en IS NULL FOR UPDATE',
                [usuarioId]
            )).rows[0];
            if (!fila?.contrasena_temporal_vence_en || contrasenaTemporalVencida(fila)) {
                await cliente.query('ROLLBACK');
                return res.status(401).json(vencido);
            }
            if (await bcrypt.compare(req.body.nueva, fila.contrasena_hash)) {
                await cliente.query('ROLLBACK');
                return res.status(400).json({ exito: false, error: 'Elegí una contraseña distinta de la temporal.' });
            }
            const hash = await bcrypt.hash(req.body.nueva, 10);
            fila = (await cliente.query(
                `UPDATE usuarios SET contrasena_hash = $2, contrasena_temporal_vence_en = NULL WHERE id = $1 RETURNING *`,
                [usuarioId, hash]
            )).rows[0];
            await revocarSesionesDeUsuario(cliente, usuarioId, 'cambio_clave');
            await cliente.query('COMMIT');
        } catch (e) {
            await cliente.query('ROLLBACK').catch(() => {});
            registrarError(e, 'No se pudo cambiar la contraseña temporal');
            return res.status(500).json({ exito: false, error: 'No se pudo guardar la contraseña. Probá de nuevo.' });
        } finally {
            cliente.release();
        }
        await auditar(fila.usuario, true, 'contraseña temporal reemplazada', req);
        return abrirSesion(req, res, fila);
    }
);

const SESION_VENCIDA = { exito: false, codigo: 'sesion_vencida', error: 'Tu sesión venció. Volvé a ingresar.' };

rutasAuth.post('/refresh', limiteRenovacion, validarRequest({ body: esquemas.renovar }), async (req, res) => {
    const cliente = await pool.connect();
    try {
        await cliente.query('BEGIN');
        const r = await rotarSesion(cliente, req.body.refreshToken, req);

        let fila = null;
        if (!r.error) {
            fila = (await cliente.query('SELECT * FROM usuarios WHERE id = $1', [r.usuarioId])).rows[0] ?? null;
        }
        await cliente.query('COMMIT');

        if (r.error === 'rotado') {
            return res.status(409).json({
                exito: false,
                codigo: 'refresh_rotado',
                error: 'La sesión se renovó hace un instante en otra pestaña. Reintentá.',
            });
        }
        if (r.error || !fila) return res.status(401).json(SESION_VENCIDA);

        let chofer = null;
        if (fila.rol === 'chofer') {
            chofer = (await consultar('SELECT codigo FROM choferes WHERE usuario_id = $1', [fila.id])).rows[0] ?? null;
        }
        return res.json({
            exito: true,
            token: firmarToken(fila, { expiresIn: duracionAccess() }),
            refreshToken: r.refreshToken,
            usuario: publicar(fila, chofer),
        });
    } catch (e) {
        await cliente.query('ROLLBACK').catch(() => {});
        registrarError(e, 'No se pudo renovar la sesión');
        return res.status(500).json({ exito: false, error: 'No se pudo renovar la sesión.' });
    } finally {
        cliente.release();
    }
});

rutasAuth.post('/logout', validarRequest({ body: esquemas.salir }), async (req, res) => {
    await cerrarSesion(pool, req.body.refreshToken);
    return res.json({ exito: true });
});

rutasAuth.post('/registro', limiteRegistro, validarRequest({ body: esquemas.registro }), async (req, res) => {
    const { nombreCompleto: nombre, usuario, contrasena, versionTerminos } = req.body;

    const hash = await bcrypt.hash(contrasena, 10);
    const insercion = await consultar(
        `INSERT INTO usuarios (usuario, contrasena_hash, rol, nombre_completo, terminos_version, terminos_aceptados_en)
         VALUES ($1, $2, 'cliente', $3, $4, now())
         ON CONFLICT (usuario) DO NOTHING
         RETURNING id`,
        [usuario, hash, nombre, versionTerminos]
    );

    if (insercion.rowCount === 0) {
        return res.status(409).json({ exito: false, error: `El usuario "${usuario}" ya está registrado.` });
    }

    return res.status(201).json({ exito: true, mensaje: `Cuenta creada. Ya podés ingresar como "${usuario}".` });
});

rutasAuth.get('/existe/:usuario', limiteLogin, validarRequest({ params: esquemas.existe }), async (req, res) => {
    const { usuario } = req.params;
    const { rows } = await consultar('SELECT 1 FROM usuarios WHERE usuario = $1', [usuario]);
    return res.json({ exito: true, existe: rows.length > 0 });
});

// Sin un proveedor de correo, la app no puede comprobar que quien pide la
// recuperación es el dueño de la cuenta. Por eso no cambia la contraseña: deja
// el pedido a soporte, que verifica la identidad por el contacto indicado y
// genera una contraseña temporal (POST /api/admin/usuarios/:id/contrasena-temporal).
// La respuesta es siempre la misma, exista o no la cuenta.
const PEDIDO_RECIBIDO = {
    exito: true,
    mensaje: 'Recibimos tu pedido. Si el usuario existe, el equipo de soporte te va a contactar por ese medio para verificar que la cuenta es tuya y darte una contraseña temporal.',
};

rutasAuth.post('/recuperar', limiteLogin, validarRequest({ body: esquemas.recuperar }), async (req, res) => {
    const { usuario, contacto, detalle } = req.body;
    try {
        const fila = (await consultar('SELECT * FROM usuarios WHERE usuario = $1', [usuario])).rows[0];
        if (sePuedeRecuperar(fila)) {
            await registrarPedidoDeRecuperacion(pool, fila, { contacto, detalle });
            await auditar(usuario, true, 'pedido de recuperación a soporte', req);
        } else {
            await auditar(usuario, false, 'pedido de recuperación no admitido', req);
        }
    } catch (e) {
        registrarError(e, 'No se pudo registrar el pedido de recuperación');
        return res.status(500).json({ exito: false, error: 'No pudimos registrar el pedido. Probá de nuevo en un rato.' });
    }
    return res.json(PEDIDO_RECIBIDO);
});

rutasAuth.get('/perfil', autenticar, async (req, res) => {
    const { rows } = await consultar('SELECT * FROM usuarios WHERE id = $1', [req.usuario.id]);
    const fila = rows[0];
    if (!fila) {
        return res.status(404).json({ exito: false, error: 'La cuenta ya no existe.' });
    }

    let chofer = null;
    if (fila.rol === 'chofer') {
        const r = await consultar('SELECT codigo FROM choferes WHERE usuario_id = $1', [fila.id]);
        chofer = r.rows[0] ?? null;
    }

    return res.json({ exito: true, usuario: publicar(fila, chofer) });
});

// Aceptar la versión vigente de los términos y la política de privacidad
// (cuentas creadas antes de que existieran, o cuando cambian).
rutasAuth.post('/terminos', autenticar, validarRequest({ body: esquemas.aceptarTerminos }), async (req, res) => {
    const { rows } = await consultar(
        `UPDATE usuarios SET terminos_version = $2, terminos_aceptados_en = now()
         WHERE id = $1 AND eliminado_en IS NULL
         RETURNING *`,
        [req.usuario.id, req.body.versionTerminos]
    );
    const fila = rows[0];
    if (!fila) return res.status(404).json({ exito: false, error: 'La cuenta ya no existe.' });
    return res.json({ exito: true, usuario: publicar(fila, await choferDeFila(fila)) });
});