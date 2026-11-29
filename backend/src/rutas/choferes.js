import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { consultar, pool } from '../db/pool.js';
import { autenticar, exigirRol } from '../middleware/auth.js';
import { emitirAccessToken } from '../servicios/sesiones.js';
import { validarRequest } from '../middleware/validar.js';
import { postulacion } from '../esquemas/choferes.js';
import { verificarIdentidad } from '../servicios/verificacionIdentidad.js';
import { compararCaras } from '../servicios/faceMatch.js';
import {
    almacenamientoDisponible,
    esProduccion,
    subirImagen,
    urlFirmada,
} from '../servicios/almacenamiento.js';
import { log } from '../observabilidad/logger.js';
import { exigirPermiso } from '../middleware/permisos.js';

function base64ABuffer(valor) {
    if (typeof valor !== 'string' || !valor) return null;
    return Buffer.from(valor.replace(/^data:image\/\w+;base64,/, ''), 'base64');
}

const __dirname = dirname(fileURLToPath(import.meta.url));

export const rutasChoferes = Router();
function generarCodigo() {
    const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = randomBytes(6);
    let codigo = '';
    for (const b of bytes) codigo += alfabeto[b % alfabeto.length];
    return `CH-${codigo}`;
}

async function guardarImagenChofer(codigo, tipo, base64) {
    const buffer = base64ABuffer(base64);
    if (!buffer) return null;

    const ruta = `choferes/${codigo}/${tipo}.jpg`;
    if (almacenamientoDisponible()) {
        return subirImagen(ruta, buffer, 'image/jpeg');
    }

    if (esProduccion()) {
        log().error({ tipo, chofer: codigo }, 'Foto del chofer descartada: falta configurar Supabase Storage');
        return null;
    }

    const dir = join(__dirname, '..', '..', 'uploads', 'choferes', codigo);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, `${tipo}.jpg`), buffer);
    return `uploads/choferes/${codigo}/${tipo}.jpg`;
}

rutasChoferes.post('/postulacion', autenticar, exigirRol('cliente'), validarRequest({ body: postulacion }), async (req, res) => {
    const { nombreCompleto, email, telefono, domicilio, dni, vehiculoId } = req.body;
    const escaneoFacialOk = Boolean(req.body.escaneoFacialOk);
    const dniEscaneado = req.body.dniEscaneado ?? '';
    const selfieBase64 = req.body.selfieBase64 ?? null;
    const dniFrenteBase64 = req.body.dniFrenteBase64 ?? null;
    const livenessOk = req.body.livenessOk ?? null;
    const vehiculo = await consultar('SELECT id FROM vehiculos WHERE id = $1', [vehiculoId]);
    if (vehiculo.rowCount === 0) {
        return res.status(400).json({ exito: false, error: 'El vehículo seleccionado no pertenece a la flota.' });
    }

    const dniUsado = await consultar('SELECT 1 FROM choferes WHERE dni = $1', [dni]);
    if (dniUsado.rowCount > 0) {
        return res.status(409).json({ exito: false, error: 'Ya existe un chofer registrado con ese DNI.' });
    }

    const verificacion = await verificarIdentidad({ nombreCompleto, dni, dniEscaneado, escaneoFacialOk, livenessOk });
    if (!verificacion.aprobada) {
        return res.status(422).json({ exito: false, error: verificacion.motivo });
    }

    let faceMatchScore = null;
    const match = await compararCaras(base64ABuffer(selfieBase64), base64ABuffer(dniFrenteBase64));
    if (match.disponible && match.caraDetectada) {
        faceMatchScore = Number(match.distancia.toFixed(4));
        if (process.env.FACE_MATCH_REQUERIDO === 'true' && !match.coincide) {
            return res.status(422).json({ exito: false, error: 'La selfie no coincide con la foto de tu DNI. Reintentá la verificación.' });
        }
    }

    const cliente = await pool.connect();
    try {
        await cliente.query('BEGIN');

        let codigo = generarCodigo();
        for (let i = 0; i < 5; i++) {
            const choque = await cliente.query('SELECT 1 FROM choferes WHERE codigo = $1', [codigo]);
            if (choque.rowCount === 0) break;
            codigo = generarCodigo();
        }

        const selfiePath = await guardarImagenChofer(codigo, 'selfie', selfieBase64);
        const dniFrentePath = await guardarImagenChofer(codigo, 'dni-frente', dniFrenteBase64);

        await cliente.query(
            `INSERT INTO choferes
                 (codigo, usuario_id, nombre_completo, email, telefono, domicilio, dni,
                  escaneo_facial_ok, verificacion_renaper, renaper_modo, metodo_verificacion,
                  selfie_path, dni_frente_path, liveness_ok, face_match_score, vehiculo_id, verificado_en)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'aprobada', $9, $10, $11, $12, $13, $14, $15, now())`,
            [codigo, req.usuario.id, nombreCompleto, email, telefono, domicilio, dni,
             escaneoFacialOk, verificacion.modo === 'real' ? 'real' : 'simulado',
             verificacion.modo, selfiePath, dniFrentePath, livenessOk, faceMatchScore, vehiculoId]
        );

        const actualizado = await cliente.query(
            `UPDATE usuarios SET rol = 'chofer', nombre_completo = $1, email = lower($3), telefono = $4
             WHERE id = $2 RETURNING *`,
            [nombreCompleto, req.usuario.id, email, telefono]
        );

        await cliente.query('COMMIT');

        const fila = actualizado.rows[0];
        return res.status(201).json({
            exito: true,
            mensaje: `¡Bienvenido al equipo! Tu ID de chofer es ${codigo}.`,
            token: emitirAccessToken(fila, req),
            usuario: {
                id: fila.id,
                usuario: fila.usuario,
                rol: fila.rol,
                nombreCompleto: fila.nombre_completo,
                chofer: { codigo },
            },
            renaperModo: verificacion.modo,
        });
    } catch (e) {
        await cliente.query('ROLLBACK');
        if (e.almacenamiento) {
            log().error({ err: e }, 'Postulación sin terminar: no se pudieron guardar las fotos');
            return res.status(502).json({ exito: false, error: 'No pudimos guardar las fotos de tu DNI. Probá de nuevo en unos minutos.' });
        }
        throw e;
    } finally {
        cliente.release();
    }
});

rutasChoferes.get('/:codigo/documentos', autenticar, exigirPermiso('choferes.ver_documentos'), async (req, res) => {
    const codigo = (req.params.codigo || '').trim().toUpperCase();
    const { rows } = await consultar(
        'SELECT selfie_path, dni_frente_path FROM choferes WHERE codigo = $1',
        [codigo]
    );
    if (rows.length === 0) {
        return res.status(404).json({ exito: false, error: 'No existe un chofer con ese código.' });
    }
    const { selfie_path, dni_frente_path } = rows[0];
    return res.json({
        exito: true,
        documentos: {
            selfie: await urlFirmada(selfie_path),
            dniFrente: await urlFirmada(dni_frente_path),
        },
    });
});
