// Escaneo del DNI desde el teléfono (pendiente #3).
//
//   Computadora (con sesión de cliente)      Teléfono (sin sesión, con el código)
//   POST /           → código y QR
//                                            GET  /codigo/:token → nombre y DNI
//                                            POST /codigo/:token → resultado
//   GET /:id         → estado; el resultado una sola vez
//   DELETE /:id      → cancela
//
// La computadora se entera del cambio por Realtime (tabla traspasos_identidad)
// o consultando GET /:id cada pocos segundos.
import { Router } from 'express';
import { pool } from '../db/pool.js';
import { autenticar, exigirRol } from '../middleware/auth.js';
import { limiteTraspasos } from '../middleware/limites.js';
import { validarRequest } from '../middleware/validar.js';
import { origenesPermitidos, origenPermitido } from '../middleware/seguridad.js';
import { resultadoTraspaso, traspasoNuevo } from '../esquemas/choferes.js';
import { generarQrDataUrl } from '../servicios/pagos/qr.js';
import {
    abrirTraspaso,
    cancelarTraspaso,
    completarTraspaso,
    consultarTraspaso,
    crearTraspaso,
    enlaceDeTraspaso,
} from '../servicios/traspasoIdentidad.js';
import { log } from '../observabilidad/logger.js';

export const rutasTraspasoIdentidad = Router();

const CODIGO_INVALIDO = 'El código venció o ya se usó. Generá uno nuevo en la computadora.';

const id = (req) => Number.parseInt(req.params.id, 10);

rutasTraspasoIdentidad.post('/', limiteTraspasos, autenticar, exigirRol('cliente'), validarRequest({ body: traspasoNuevo }), async (req, res) => {
    const { nombreCompleto, dni, urlBase } = req.body;
    // El QR solo apunta a una Web App conocida: nadie puede usar la API para
    // fabricar un QR de Logitrak que lleve a otro sitio.
    const origen = new URL(urlBase).origin;
    if (!origenPermitido(origen, origenesPermitidos(), { redLocal: process.env.CORS_RED_LOCAL !== 'false' })) {
        return res.status(400).json({ exito: false, error: 'La dirección de la aplicación no está permitida.' });
    }

    const t = await crearTraspaso(pool, req.usuario.id, { nombreCompleto, dni });
    const enlace = enlaceDeTraspaso(urlBase, t.token);
    res.set('Cache-Control', 'no-store');
    return res.status(201).json({
        exito: true,
        traspaso: { id: t.id, expiraEn: t.expiraEn, enlace, qr: await generarQrDataUrl(enlace) },
    });
});

rutasTraspasoIdentidad.get('/codigo/:token', limiteTraspasos, async (req, res) => {
    const t = await abrirTraspaso(pool, req.params.token);
    if (!t) return res.status(404).json({ exito: false, error: CODIGO_INVALIDO });
    res.set('Cache-Control', 'no-store');
    return res.json({ exito: true, traspaso: t });
});

rutasTraspasoIdentidad.post('/codigo/:token', limiteTraspasos, validarRequest({ body: resultadoTraspaso }), async (req, res) => {
    const resultado = {
        dniEscaneado: req.body.dniEscaneado,
        selfieBase64: req.body.selfieBase64 ?? null,
        dniFrenteBase64: req.body.dniFrenteBase64 ?? null,
        livenessOk: req.body.livenessOk ?? false,
    };
    if (!(await completarTraspaso(pool, req.params.token, resultado))) {
        return res.status(404).json({ exito: false, error: CODIGO_INVALIDO });
    }
    log().info('Escaneo de identidad recibido desde el teléfono');
    return res.json({ exito: true, mensaje: 'Listo. Volvé a la computadora para terminar la postulación.' });
});

rutasTraspasoIdentidad.get('/:id', autenticar, async (req, res) => {
    const t = Number.isInteger(id(req)) ? await consultarTraspaso(pool, req.usuario.id, id(req)) : null;
    if (!t) return res.status(404).json({ exito: false, error: 'No existe ese código.' });
    res.set('Cache-Control', 'no-store');
    return res.json({ exito: true, traspaso: t });
});

rutasTraspasoIdentidad.delete('/:id', autenticar, async (req, res) => {
    const ok = Number.isInteger(id(req)) && (await cancelarTraspaso(pool, req.usuario.id, id(req)));
    return ok
        ? res.json({ exito: true })
        : res.status(404).json({ exito: false, error: 'No hay un código activo para cancelar.' });
});
