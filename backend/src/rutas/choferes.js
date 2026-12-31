import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { consultar, pool } from '../db/pool.js';
import { autenticar, exigirRol } from '../middleware/auth.js';
import { emitirAccessToken } from '../servicios/sesiones.js';
import { validarRequest } from '../middleware/validar.js';
import { documentosChofer, postulacion, revisionDocumento } from '../esquemas/choferes.js';
import {
    NOMBRES_DOCUMENTO,
    TIPOS_DOCUMENTO,
    estadoDocumentacion,
    problemaDelDocumento,
    puedeEximirVtv,
    vencimientoDe,
} from '../servicios/documentacionChofer.js';
import { anotarParaBorrar } from '../servicios/archivosPorBorrar.js';
import { registrarEvento } from '../outbox/index.js';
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
async function codigoLibre(cliente) {
    for (let i = 0; i < 5; i++) {
        const codigo = generarCodigo();
        const choque = await cliente.query('SELECT 1 FROM choferes WHERE codigo = $1', [codigo]);
        if (!choque.rowCount) return codigo;
    }
    throw new Error('No se pudo generar un código de chofer libre.');
}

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

        const cuenta = await cliente.query('SELECT email FROM usuarios WHERE id = $1 FOR UPDATE', [req.usuario.id]);
        if (cuenta.rows[0]?.email && cuenta.rows[0].email.toLowerCase() !== email.toLowerCase()) {
            await cliente.query('ROLLBACK');
            return res.status(409).json({ exito: false, error: 'Usá el correo de tu perfil o confirmá primero el cambio de dirección.' });
        }
        const codigo = await codigoLibre(cliente);

        const selfiePath = await guardarImagenChofer(codigo, 'selfie', selfieBase64);
        const dniFrentePath = await guardarImagenChofer(codigo, 'dni-frente', dniFrenteBase64);

        await cliente.query(
            `INSERT INTO choferes
                 (codigo, usuario_id, nombre_completo, email, telefono, domicilio, dni,
                  escaneo_facial_ok, verificacion_renaper, renaper_modo, metodo_verificacion,
                  selfie_path, dni_frente_path, liveness_ok, face_match_score, vehiculo_id, verificado_en,
                  documentacion_obligatoria)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'aprobada', $9, $10, $11, $12, $13, $14, $15, now(), TRUE)`,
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
            token: emitirAccessToken(fila),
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

// ─── Documentación del chofer y del vehículo ────────────────────────────────

const COLUMNAS_DOCUMENTO = `tipo, archivo_path, vence_en, emitido_en, detalle, estado, motivo_rechazo,
                            revisado_en, actualizado_en`;

const aFecha = (f) => (f instanceof Date ? f.toISOString().slice(0, 10) : f ?? null);

function publicarDocumento(d, url = undefined) {
    return {
        tipo: d.tipo,
        nombre: NOMBRES_DOCUMENTO[d.tipo],
        venceEn: aFecha(d.vence_en),
        emitidoEn: aFecha(d.emitido_en),
        detalle: d.detalle ?? {},
        estado: d.estado,
        motivoRechazo: d.motivo_rechazo,
        revisadoEn: d.revisado_en,
        actualizadoEn: d.actualizado_en,
        tieneFoto: Boolean(d.archivo_path),
        ...(url !== undefined ? { fotoUrl: url } : {}),
    };
}

function publicarVehiculo(c) {
    return {
        id: c.vehiculo_id,
        patente: c.patente,
        marcaModelo: c.vehiculo_marca_modelo,
        anio: c.vehiculo_anio,
    };
}

async function fichaDocumental(choferId) {
    const [chofer, docs] = await Promise.all([
        consultar(
            `SELECT id, codigo, vehiculo_id, patente, vehiculo_marca_modelo, vehiculo_anio, cuit,
                    documentacion_obligatoria
             FROM choferes WHERE id = $1`,
            [choferId]
        ),
        consultar(`SELECT ${COLUMNAS_DOCUMENTO} FROM documentos_chofer WHERE chofer_id = $1`, [choferId]),
    ]);
    const c = chofer.rows[0];
    return {
        chofer: c,
        documentos: docs.rows,
        estado: estadoDocumentacion(docs.rows, { obligatoria: c.documentacion_obligatoria }),
    };
}

async function choferPropio(usuarioId) {
    const { rows } = await consultar('SELECT id FROM choferes WHERE usuario_id = $1', [usuarioId]);
    return rows[0]?.id ?? null;
}

function problemaParaElChofer(tipo, datos, chofer) {
    const problema = problemaDelDocumento(tipo, datos, { vehiculoId: chofer.vehiculo_id });
    if (problema || tipo !== 'vtv' || !datos.exenta || puedeEximirVtv(chofer.vehiculo_anio)) return problema;
    return chofer.vehiculo_anio
        ? 'Tu vehículo ya tiene que tener la VTV o RTO: cargá el vencimiento y la foto.'
        : 'Primero cargá la cédula del vehículo, con su año.';
}

// Lo que se guarda de cada documento además de la foto y las fechas.
function detalleDe(tipo, datos) {
    switch (tipo) {
        case 'licencia': return { categoria: datos.categoria };
        case 'seguro': return { aseguradora: datos.aseguradora, poliza: datos.poliza, usoComercial: true };
        case 'vtv': return { exenta: Boolean(datos.exenta) };
        case 'arca': return { condicion: datos.condicion };
        case 'cedula': return { patente: datos.patente, marcaModelo: datos.marcaModelo, anio: datos.anio };
        default: return {};
    }
}

rutasChoferes.get('/yo/documentacion', autenticar, exigirRol('chofer'), async (req, res) => {
    const id = await choferPropio(req.usuario.id);
    if (!id) return res.status(403).json({ exito: false, error: 'Tu ficha de chofer no está disponible.' });
    const { chofer, documentos, estado } = await fichaDocumental(id);
    return res.json({
        exito: true,
        vehiculo: publicarVehiculo(chofer),
        documentos: documentos.map((d) => publicarDocumento(d)),
        estado,
    });
});

rutasChoferes.put('/yo/documentacion/:tipo', autenticar, exigirRol('chofer'), async (req, res) => {
    const tipo = req.params.tipo;
    if (!TIPOS_DOCUMENTO.includes(tipo)) {
        return res.status(404).json({ exito: false, error: 'Ese documento no existe.' });
    }
    const resultado = documentosChofer[tipo].safeParse(req.body ?? {});
    if (!resultado.success) {
        return res.status(400).json({ exito: false, error: resultado.error.issues[0].message });
    }
    const datos = resultado.data;

    const { rows } = await consultar(
        'SELECT id, codigo, vehiculo_id, vehiculo_anio FROM choferes WHERE usuario_id = $1',
        [req.usuario.id]
    );
    const chofer = rows[0];
    if (!chofer) return res.status(403).json({ exito: false, error: 'Tu ficha de chofer no está disponible.' });

    const problema = problemaParaElChofer(tipo, datos, chofer);
    if (problema) return res.status(422).json({ exito: false, error: problema });

    let ruta = null;
    try {
        if (datos.fotoBase64) ruta = await guardarImagenChofer(chofer.codigo, `doc-${tipo}-${Date.now()}`, datos.fotoBase64);
    } catch (e) {
        if (!e.almacenamiento) throw e;
        log().error({ err: e, tipo }, 'No se pudo guardar la foto del documento');
        return res.status(502).json({ exito: false, error: 'No pudimos guardar la foto. Probá de nuevo en unos minutos.' });
    }

    const cliente = await pool.connect();
    try {
        await cliente.query('BEGIN');
        const anterior = await cliente.query(
            'SELECT archivo_path FROM documentos_chofer WHERE chofer_id = $1 AND tipo = $2 FOR UPDATE',
            [chofer.id, tipo]
        );
        const { rows: guardado } = await cliente.query(
            `INSERT INTO documentos_chofer (chofer_id, tipo, archivo_path, vence_en, emitido_en, detalle)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (chofer_id, tipo) DO UPDATE SET
                 archivo_path = EXCLUDED.archivo_path, vence_en = EXCLUDED.vence_en,
                 emitido_en = EXCLUDED.emitido_en, detalle = EXCLUDED.detalle,
                 estado = 'pendiente', motivo_rechazo = NULL, revisado_por = NULL, revisado_en = NULL,
                 aviso_30_en = NULL, aviso_7_en = NULL, aviso_vencido_en = NULL, actualizado_en = now()
             RETURNING ${COLUMNAS_DOCUMENTO}`,
            [chofer.id, tipo, ruta, vencimientoDe(tipo, datos), datos.emitidoEn ?? null, detalleDe(tipo, datos)]
        );
        if (tipo === 'cedula') {
            await cliente.query(
                'UPDATE choferes SET patente = $2, vehiculo_marca_modelo = $3, vehiculo_anio = $4 WHERE id = $1',
                [chofer.id, datos.patente, datos.marcaModelo, datos.anio]
            );
        }
        if (tipo === 'arca') await cliente.query('UPDATE choferes SET cuit = $2 WHERE id = $1', [chofer.id, datos.cuit]);
        const viejo = anterior.rows[0]?.archivo_path;
        if (viejo && viejo !== ruta) await anotarParaBorrar(cliente, [viejo], 'documento-reemplazado');
        await cliente.query('COMMIT');

        const { estado } = await fichaDocumental(chofer.id);
        return res.json({
            exito: true,
            mensaje: `Recibimos el documento (${NOMBRES_DOCUMENTO[tipo]}). El equipo lo va a revisar.`,
            documento: publicarDocumento(guardado[0]),
            estado,
        });
    } catch (e) {
        await cliente.query('ROLLBACK');
        if (ruta) await anotarParaBorrar(pool, [ruta], 'documento-sin-guardar').catch(() => {});
        throw e;
    } finally {
        cliente.release();
    }
});

// Bandeja del equipo: documentos cargados o renovados que nadie revisó todavía.
rutasChoferes.get('/documentacion/pendientes', autenticar, exigirPermiso('choferes.ver_documentos'), async (_req, res) => {
    const { rows } = await consultar(
        `SELECT c.codigo, c.nombre_completo, c.vehiculo_id, c.patente, v.nombre AS vehiculo_nombre,
                d.tipo, d.vence_en, d.emitido_en, d.detalle, d.estado, d.motivo_rechazo, d.revisado_en,
                d.actualizado_en, d.archivo_path
         FROM documentos_chofer d
         JOIN choferes c ON c.id = d.chofer_id
         LEFT JOIN vehiculos v ON v.id = c.vehiculo_id
         WHERE d.estado = 'pendiente'
         ORDER BY d.actualizado_en ASC
         LIMIT 100`
    );
    return res.json({
        exito: true,
        pendientes: rows.map((r) => ({
            chofer: { codigo: r.codigo, nombreCompleto: r.nombre_completo, vehiculo: r.vehiculo_nombre, patente: r.patente },
            documento: publicarDocumento(r),
        })),
    });
});

// Ficha documental completa de un chofer, con las fotos (links que vencen en minutos).
rutasChoferes.get('/:codigo/documentacion', autenticar, exigirPermiso('choferes.ver_documentos'), async (req, res) => {
    const codigo = (req.params.codigo || '').trim().toUpperCase();
    const { rows } = await consultar('SELECT id FROM choferes WHERE codigo = $1', [codigo]);
    if (!rows[0]) return res.status(404).json({ exito: false, error: 'No existe un chofer con ese código.' });
    const { chofer, documentos, estado } = await fichaDocumental(rows[0].id);
    const lista = [];
    for (const d of documentos) lista.push(publicarDocumento(d, await urlFirmada(d.archivo_path)));
    return res.json({ exito: true, codigo, vehiculo: publicarVehiculo(chofer), cuit: chofer.cuit, documentos: lista, estado });
});

rutasChoferes.post(
    '/:codigo/documentacion/:tipo/revision',
    autenticar,
    exigirPermiso('choferes.ver_documentos'),
    validarRequest({ body: revisionDocumento }),
    async (req, res) => {
        const codigo = (req.params.codigo || '').trim().toUpperCase();
        const tipo = req.params.tipo;
        if (!TIPOS_DOCUMENTO.includes(tipo)) return res.status(404).json({ exito: false, error: 'Ese documento no existe.' });
        const { aprobado, motivo } = req.body;

        const cliente = await pool.connect();
        try {
            await cliente.query('BEGIN');
            const { rows } = await cliente.query(
                `UPDATE documentos_chofer d
                 SET estado = $3, motivo_rechazo = $4, revisado_por = $5, revisado_en = now()
                 FROM choferes c
                 WHERE c.id = d.chofer_id AND c.codigo = $1 AND d.tipo = $2
                 RETURNING d.tipo, d.estado, d.motivo_rechazo, d.vence_en, c.usuario_id`,
                [codigo, tipo, aprobado ? 'aprobado' : 'rechazado', aprobado ? null : motivo, req.usuario.id]
            );
            if (!rows[0]) {
                await cliente.query('ROLLBACK');
                return res.status(404).json({ exito: false, error: 'Ese chofer no cargó este documento.' });
            }
            await registrarEvento(cliente, {
                tipoAgregado: 'chofer',
                idAgregado: codigo,
                tipo: 'chofer.documento_revisado',
                datos: { usuarioId: rows[0].usuario_id, tipoDocumento: tipo, aprobado, motivo: aprobado ? null : motivo },
            });
            await cliente.query('COMMIT');
            return res.json({
                exito: true,
                mensaje: aprobado
                    ? `Documento aprobado: ${NOMBRES_DOCUMENTO[tipo]}.`
                    : `Documento rechazado: ${NOMBRES_DOCUMENTO[tipo]}. Le avisamos al chofer.`,
            });
        } catch (e) {
            await cliente.query('ROLLBACK');
            throw e;
        } finally {
            cliente.release();
        }
    }
);
