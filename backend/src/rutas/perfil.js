import bcrypt from '../servicios/contrasenas.js';
import { Router } from 'express';
import { ocupado, solicitarCambio } from '../servicios/cambioCorreo.js';
import { configuracionCorreo } from '../servicios/correoAcceso.js';
import { consultar, pool } from '../db/pool.js';
import { autenticar } from '../middleware/auth.js';
import { crearSesion, emitirAccessToken, revocarSesionesDeUsuario } from '../servicios/sesiones.js';
import { permisosDe } from '../middleware/permisos.js';
import { limiteExportacion, limiteLogin } from '../middleware/limites.js';
import { validarRequest } from '../middleware/validar.js';
import { actualizarDatos, eliminarCuenta, exportarDatos } from '../esquemas/perfil.js';
import { nombreDelArchivo, reunirExportacion, zipDeExportacion } from '../servicios/exportacionCuenta.js';
import { anonimizarCuenta, impedimentoParaEliminar } from '../servicios/eliminacionCuenta.js';
import { anotarParaBorrar, borrarAhora } from '../servicios/archivosPorBorrar.js';
import { log, registrarError } from '../observabilidad/logger.js';

export const rutasPerfil = Router();

const ES_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

rutasPerfil.get('/editable', autenticar, async (req, res) => {
    const { rows } = await consultar(
        'SELECT id, usuario, rol, nombre_completo, email, telefono FROM usuarios WHERE id = $1',
        [req.usuario.id]
    );
    const u = rows[0];
    if (!u) {
        return res.status(404).json({ exito: false, error: 'La cuenta ya no existe.' });
    }

    let chofer = null;
    if (u.rol === 'chofer') {
        const r = await consultar(
            'SELECT codigo, email, telefono, domicilio, dni, vehiculo_id FROM choferes WHERE usuario_id = $1',
            [u.id]
        );
        const c = r.rows[0];
        if (c) {
            chofer = {
                codigo: c.codigo,
                email: c.email,
                telefono: c.telefono,
                domicilio: c.domicilio,
                dni: c.dni,
                vehiculoId: c.vehiculo_id,
            };
        }
    }

    return res.json({
        exito: true,
        perfil: {
            usuario: u.usuario,
            rol: u.rol,
            nombreCompleto: u.nombre_completo,
            email: u.email ?? chofer?.email ?? null,
            telefono: u.telefono ?? chofer?.telefono ?? null,
            chofer,
        },
    });
});

// Nombre, email y teléfono desde Mi Perfil. Cada cambio vuelve a pedir la
// contraseña y el servidor la comprueba antes de guardar: no alcanza con tener
// la sesión abierta. Para un chofer, la ficha queda sincronizada con la cuenta.
rutasPerfil.put('/datos', limiteLogin, autenticar, validarRequest({ body: actualizarDatos }), async (req, res) => {
    const { contrasenaActual, nombreCompleto, email, telefono } = req.body;
    const cliente = await pool.connect();
    try {
        await cliente.query('BEGIN');
        const usuario = (await cliente.query('SELECT * FROM usuarios WHERE id = $1 AND eliminado_en IS NULL FOR UPDATE', [req.usuario.id])).rows[0];
        if (!usuario) {
            await cliente.query('ROLLBACK');
            return res.status(404).json({ exito: false, error: 'La cuenta ya no existe.' });
        }
        if (!(await bcrypt.compare(contrasenaActual, usuario.contrasena_hash))) {
            await cliente.query('ROLLBACK');
            return res.status(401).json({ exito: false, codigo: 'contrasena_incorrecta', error: 'La contraseña actual no es correcta.' });
        }
        const chofer = (await cliente.query('SELECT id, email FROM choferes WHERE usuario_id = $1', [usuario.id])).rows[0];
        // El nombre del chofer es el verificado con su DNI: solo lo corrige el equipo.
        if (chofer && nombreCompleto !== undefined && nombreCompleto !== usuario.nombre_completo) {
            await cliente.query('ROLLBACK');
            return res.status(409).json({
                exito: false,
                codigo: 'nombre_verificado',
                error: 'Tu nombre es el que verificamos con tu DNI. Si hay un error, escribinos desde el Centro de ayuda.',
            });
        }
        if (chofer && (email === '' || telefono === '')) {
            await cliente.query('ROLLBACK');
            return res.status(400).json({ exito: false, error: 'Como chofer, necesitás un email y un teléfono para que te contacten.' });
        }
        const anterior = (usuario.email || chofer?.email || '').toLowerCase();
        if (email && email !== anterior) {
            if (await ocupado(cliente, email, usuario.id)) {
                await cliente.query('ROLLBACK');
                return res.status(409).json({ exito: false, error: 'Ese email ya lo usa otra cuenta.' });
            }
            if (anterior || configuracionCorreo()) {
                if (nombreCompleto !== undefined || telefono !== undefined) {
                    await cliente.query('ROLLBACK');
                    return res.status(400).json({ exito: false, error: 'Cambiá el correo por separado.' });
                }
                return await solicitarCambio(cliente, usuario.id, email, res);
            }
        }

        const valores = {
            nombre_completo: nombreCompleto,
            email: email === undefined ? undefined : email || null,
            telefono: telefono === undefined ? undefined : telefono || null,
        };
        const sets = [];
        const params = [usuario.id];
        for (const [columna, valor] of Object.entries(valores)) {
            if (valor === undefined) continue;
            params.push(valor);
            sets.push(`${columna} = $${params.length}`);
        }
        const fila = (await cliente.query(`UPDATE usuarios SET ${sets.join(', ')} WHERE id = $1 RETURNING *`, params)).rows[0];
        if (chofer && sets.length) {
            await cliente.query(`UPDATE choferes SET ${sets.join(', ')} WHERE usuario_id = $1`, params);
        }
        await cliente.query('COMMIT');

        const cambiados = Object.keys(valores).filter((k) => valores[k] !== undefined);
        log().info({ campos: cambiados }, 'Datos de la cuenta actualizados por su titular');
        const codigoChofer = chofer ? (await consultar('SELECT codigo FROM choferes WHERE id = $1', [chofer.id])).rows[0]?.codigo : null;
        return res.json({
            exito: true,
            token: emitirAccessToken(fila),
            usuario: {
                id: fila.id,
                usuario: fila.usuario,
                rol: fila.rol,
                nombreCompleto: fila.nombre_completo,
                chofer: codigoChofer ? { codigo: codigoChofer } : null,
            },
            perfil: { nombreCompleto: fila.nombre_completo, email: fila.email, telefono: fila.telefono },
        });
    } catch (e) {
        await cliente.query('ROLLBACK').catch(() => {});
        registrarError(e, 'No se pudieron actualizar los datos de la cuenta');
        return res.status(500).json({ exito: false, error: 'No se pudieron guardar los datos. Probá de nuevo.' });
    } finally {
        cliente.release();
    }
});

rutasPerfil.put('/', autenticar, async (req, res) => {
    const b = req.body ?? {};
    const id = req.usuario.id;
    const rol = req.usuario.rol;

    const nombreCompleto = typeof b.nombreCompleto === 'string' ? b.nombreCompleto.trim() : null;
    if (nombreCompleto !== null && nombreCompleto.length < 3) {
        return res.status(400).json({ exito: false, error: 'El nombre debe tener al menos 3 caracteres.' });
    }
    if (nombreCompleto !== null && nombreCompleto.length > 120) {
        return res.status(400).json({ exito: false, error: 'El nombre no puede superar los 120 caracteres.' });
    }

    let nuevoHash = null;
    if (b.contrasenaNueva || b.contrasenaActual) {
        const nueva = b.contrasenaNueva || '';
        if (nueva.length < 8) {
            return res.status(400).json({ exito: false, error: 'La nueva contraseña debe tener al menos 8 caracteres.' });
        }
        const actual = await consultar('SELECT contrasena_hash FROM usuarios WHERE id = $1', [id]);
        const ok = await bcrypt.compare(b.contrasenaActual || '', actual.rows[0]?.contrasena_hash ?? '');
        if (!ok) {
            return res.status(400).json({ exito: false, error: 'La contraseña actual no es correcta.' });
        }
        nuevoHash = await bcrypt.hash(nueva, 10);
    }

    const cliente = await pool.connect();
    try {
        await cliente.query('BEGIN');

        if (nombreCompleto !== null) {
            await cliente.query('UPDATE usuarios SET nombre_completo = $1 WHERE id = $2', [nombreCompleto, id]);
        }
        if (nuevoHash) {
            await cliente.query('UPDATE usuarios SET contrasena_hash = $1, contrasena_temporal_vence_en = NULL WHERE id = $2', [nuevoHash, id]);
            // Si alguien más conocía la contraseña, sus sesiones dejan de servir.
            // Este dispositivo recibe una sesión nueva más abajo.
            await revocarSesionesDeUsuario(cliente, id, 'cambio_clave');
        }

        if (rol === 'chofer') {
            const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : null;
            const telefono = typeof b.telefono === 'string' ? b.telefono.trim() : null;
            const domicilio = typeof b.domicilio === 'string' ? b.domicilio.trim() : null;
            const vehiculoId = typeof b.vehiculoId === 'string' ? b.vehiculoId.trim() : null;

            if (email !== null && (email.length > 120 || !ES_EMAIL.test(email))) {
                throw { status: 400, msg: 'Ingresá un email válido.' };
            }
            if (telefono !== null && (telefono.length > 30 || telefono.replace(/\D/g, '').length < 8)) {
                throw { status: 400, msg: 'Ingresá un teléfono válido.' };
            }
            if (domicilio !== null && (domicilio.length < 6 || domicilio.length > 200)) {
                throw { status: 400, msg: 'Ingresá tu domicilio completo (hasta 200 caracteres).' };
            }
            if (vehiculoId !== null) {
                const v = await cliente.query('SELECT 1 FROM vehiculos WHERE id = $1', [vehiculoId]);
                if (v.rowCount === 0) throw { status: 400, msg: 'El vehículo no pertenece a la flota.' };
            }
            if (email !== null) {
                const ficha = await cliente.query('SELECT email FROM choferes WHERE usuario_id = $1', [id]);
                if (email !== ficha.rows[0]?.email?.toLowerCase()) {
                    throw { status: 409, msg: 'Para cambiar el correo, confirmalo desde Mi perfil.' };
                }
            }

            const sets = [];
            const params = [];
            const campos = [
                ['telefono', telefono],
                ['domicilio', domicilio],
                ['vehiculo_id', vehiculoId],
                ['nombre_completo', nombreCompleto],
            ];
            for (const [col, val] of campos) {
                if (val !== null) {
                    params.push(val);
                    sets.push(`${col} = $${params.length}`);
                }
            }
            if (sets.length) {
                params.push(id);
                await cliente.query(
                    `UPDATE choferes SET ${sets.join(', ')} WHERE usuario_id = $${params.length}`,
                    params
                );
            }
        }

        const actualizado = await cliente.query('SELECT * FROM usuarios WHERE id = $1', [id]);
        await cliente.query('COMMIT');

        const fila = actualizado.rows[0];
        let chofer = null;
        if (fila.rol === 'chofer') {
            const r = await consultar('SELECT codigo FROM choferes WHERE usuario_id = $1', [id]);
            chofer = r.rows[0] ?? null;
        }

        const respuesta = {
            exito: true,
            token: emitirAccessToken(fila),
            // Igual que al iniciar sesión: la app reemplaza el usuario guardado
            // con esto, así que tiene que traer los permisos y el 2FA.
            usuario: {
                id: fila.id,
                usuario: fila.usuario,
                rol: fila.rol,
                permisos: permisosDe(fila.rol),
                nombreCompleto: fila.nombre_completo,
                chofer: chofer ? { codigo: chofer.codigo } : null,
                dobleFactor: Boolean(fila.totp_activado_en),
            },
        };
        if (nuevoHash) respuesta.refreshToken = await crearSesion(pool, id, req);
        return res.json(respuesta);
    } catch (e) {
        await cliente.query('ROLLBACK');
        if (e && e.status) {
            return res.status(e.status).json({ exito: false, error: e.msg });
        }
        registrarError(e, 'No se pudo actualizar el perfil');
        return res.status(500).json({ exito: false, error: 'No se pudo actualizar el perfil.' });
    } finally {
        cliente.release();
    }
});

rutasPerfil.get('/resumen', autenticar, async (req, res) => {
    const id = req.usuario.id;

    const [usuario, envios, cupones] = await Promise.all([
        consultar('SELECT usuario, nombre_completo, rol, creado_en FROM usuarios WHERE id = $1', [id]),
        consultar(
            `SELECT
                 COUNT(*)::int                                     AS total,
                 COUNT(*) FILTER (WHERE estado = 'entregado')::int AS entregados
             FROM envios WHERE cliente_id = $1`,
            [id]
        ),
        consultar(
            `SELECT COUNT(*) FILTER (WHERE estado = 'activo' AND vence_en > now())::int AS activos
             FROM cupones WHERE cliente_id = $1`,
            [id]
        ),
    ]);

    const u = usuario.rows[0];
    if (!u) {
        return res.status(404).json({ exito: false, error: 'La cuenta ya no existe.' });
    }

    return res.json({
        exito: true,
        resumen: {
            usuario: u.usuario,
            nombreCompleto: u.nombre_completo,
            rol: u.rol,
            enviosTotales: envios.rows[0].total,
            enviosEntregados: envios.rows[0].entregados,
            cuponesActivos: cupones.rows[0].activos,
            clienteDesde: new Date(u.creado_en).getFullYear(),
        },
    });
});

rutasPerfil.post('/exportar', limiteExportacion, autenticar, validarRequest({ body: exportarDatos }), async (req, res) => {
    const usuario = (
        await consultar('SELECT usuario, contrasena_hash FROM usuarios WHERE id = $1 AND eliminado_en IS NULL', [req.usuario.id])
    ).rows[0];
    if (!usuario) {
        return res.status(404).json({ exito: false, error: 'La cuenta ya no existe.' });
    }
    if (!(await bcrypt.compare(req.body.contrasena, usuario.contrasena_hash))) {
        return res.status(401).json({ exito: false, error: 'La contraseña no es correcta.' });
    }

    const ahora = new Date();
    const reunido = await reunirExportacion(pool, req.usuario.id, ahora);
    if (!reunido) {
        return res.status(404).json({ exito: false, error: 'La cuenta ya no existe.' });
    }
    res.set('Cache-Control', 'no-store');

    if (!req.body.conArchivos) {
        log().info('Copia de los datos de la cuenta descargada por su titular');
        return res.json({ exito: true, archivo: nombreDelArchivo(usuario.usuario, ahora), datos: reunido.datos });
    }

    // El .zip viaja en base64, como el comprobante en PDF, para que la app lo
    // guarde igual en la web, en Android y en iOS.
    const { zip, datos } = await zipDeExportacion(reunido, { ahora });
    log().info(
        { archivos: datos.archivos.incluidos, noIncluidos: datos.archivos.noIncluidos.length, bytes: zip.length },
        'Copia completa de los datos de la cuenta descargada por su titular'
    );
    return res.json({
        exito: true,
        archivo: nombreDelArchivo(usuario.usuario, ahora, 'zip'),
        zipBase64: zip.toString('base64'),
        datos,
    });
});

rutasPerfil.post('/eliminar-cuenta', limiteLogin, autenticar, validarRequest({ body: eliminarCuenta }), async (req, res) => {
    const cliente = await pool.connect();
    let archivos;
    try {
        await cliente.query('BEGIN');
        const usuario = (await cliente.query('SELECT * FROM usuarios WHERE id = $1 FOR UPDATE', [req.usuario.id])).rows[0];

        if (!usuario || usuario.eliminado_en) {
            await cliente.query('ROLLBACK');
            return res.status(404).json({ exito: false, error: 'La cuenta ya no existe.' });
        }
        if (!(await bcrypt.compare(req.body.contrasena, usuario.contrasena_hash))) {
            await cliente.query('ROLLBACK');
            return res.status(401).json({ exito: false, error: 'La contraseña no es correcta.' });
        }

        const impedimento = await impedimentoParaEliminar(cliente, usuario);
        if (impedimento) {
            await cliente.query('ROLLBACK');
            return res.status(impedimento.estado).json({ exito: false, error: impedimento.error });
        }

        archivos = await anonimizarCuenta(cliente, usuario);
        await cliente.query('COMMIT');
    } catch (e) {
        await cliente.query('ROLLBACK').catch(() => {});
        registrarError(e, 'No se pudo eliminar la cuenta');
        return res.status(500).json({ exito: false, error: 'No se pudo eliminar la cuenta. Probá de nuevo.' });
    } finally {
        cliente.release();
    }

    const pendientes = await borrarAhora(archivos);
    if (pendientes.length) {
        // Se reintentan solos con el trabajo `borrar-archivos`.
        await anotarParaBorrar(pool, pendientes, 'cuenta eliminada').catch((e) =>
            registrarError(e, 'No se pudieron anotar los archivos sin borrar', { archivos: pendientes })
        );
        log().warn({ cantidad: pendientes.length }, 'Archivos de la cuenta eliminada sin borrar: quedan para reintentar');
    }
    log().info('Cuenta eliminada por pedido de su titular');

    return res.json({
        exito: true,
        mensaje: 'Tu cuenta fue eliminada. Conservamos solo los comprobantes de pago que la ley obliga a guardar, sin tus datos.',
    });
});
