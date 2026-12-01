// Botón de arrepentimiento (Resolución 424/2020 de la Secretaría de Comercio
// Interior): cualquier persona puede pedir revocar la contratación sin
// iniciar sesión y recibe en el momento un código para seguirlo. El equipo lo
// ve en el panel y, si el pedido trae un envío conocido, también como una
// consulta de soporte del cliente de ese envío.
import { Router } from 'express';
import { consultar, pool } from '../db/pool.js';
import { autenticar } from '../middleware/auth.js';
import { exigirPermiso } from '../middleware/permisos.js';
import { limiteArrepentimiento } from '../middleware/limites.js';
import { validarRequest } from '../middleware/validar.js';
import { registrarError } from '../observabilidad/logger.js';
import * as esquemas from '../esquemas/arrepentimiento.js';

export const ASUNTO_ARREPENTIMIENTO = 'Botón de arrepentimiento';

export const rutasArrepentimiento = Router();

function textoParaSoporte({ codigo, nombre, contacto, detalle }) {
    return [
        `Pedido de arrepentimiento ${codigo}, hecho desde el botón de la página de inicio.`,
        `Nombre: ${nombre}`,
        `Contacto indicado: ${contacto}`,
        detalle ? `Comentario: ${detalle}` : null,
        'Hay que revocar la contratación y devolver el importe por el mismo medio de pago, sin costo para el cliente (artículo 34 de la Ley 24.240).',
    ]
        .filter(Boolean)
        .join('\n');
}

rutasArrepentimiento.post('/', limiteArrepentimiento, validarRequest({ body: esquemas.pedido }), async (req, res) => {
    const { nombre, contacto, codigoEnvio, detalle } = req.body;
    const cliente = await pool.connect();
    try {
        await cliente.query('BEGIN');
        const envio = codigoEnvio
            ? (await cliente.query('SELECT id, cliente_id FROM envios WHERE codigo = $1', [codigoEnvio])).rows[0]
            : undefined;

        const fila = (await cliente.query(
            `INSERT INTO arrepentimientos (nombre, contacto, codigo_envio, envio_id, detalle)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, codigo`,
            [nombre, contacto, codigoEnvio ?? null, envio?.id ?? null, detalle ?? null]
        )).rows[0];

        if (envio) {
            const ticketId = (await cliente.query(
                `INSERT INTO soporte_tickets (usuario_id, envio_id, asunto, categoria, estado)
                 VALUES ($1, $2, $3, 'problema_pago', 'escalado') RETURNING id`,
                [envio.cliente_id, envio.id, ASUNTO_ARREPENTIMIENTO]
            )).rows[0].id;
            await cliente.query(
                `INSERT INTO soporte_mensajes (ticket_id, autor, autor_nombre, texto) VALUES ($1, 'bot', 'Logitrak', $2)`,
                [ticketId, textoParaSoporte({ codigo: fila.codigo, nombre, contacto, detalle })]
            );
            await cliente.query('UPDATE arrepentimientos SET ticket_id = $1 WHERE id = $2', [ticketId, fila.id]);
        }
        await cliente.query('COMMIT');

        return res.status(201).json({
            exito: true,
            codigo: fila.codigo,
            mensaje: `Recibimos tu pedido. Tu código es ${fila.codigo}: guardalo. Te contactamos por el medio que indicaste.`,
        });
    } catch (e) {
        await cliente.query('ROLLBACK').catch(() => undefined);
        registrarError(e, 'No se pudo registrar el pedido de arrepentimiento');
        return res.status(500).json({ exito: false, error: 'No pudimos registrar el pedido. Probá de nuevo en un rato.' });
    } finally {
        cliente.release();
    }
});

const publicar = (f) => ({
    codigo: f.codigo,
    nombre: f.nombre,
    contacto: f.contacto,
    codigoEnvio: f.codigo_envio,
    envioEncontrado: f.envio_id !== null,
    ticket: f.ticket_codigo ?? null,
    detalle: f.detalle,
    creadoEn: f.creado_en,
    atendidoEn: f.atendido_en,
});

// Pendientes primero, del más viejo al más nuevo; después los últimos atendidos.
rutasArrepentimiento.get('/', autenticar, exigirPermiso('soporte.atender'), async (_req, res) => {
    const { rows } = await consultar(
        `SELECT a.*, t.codigo AS ticket_codigo
         FROM arrepentimientos a
         LEFT JOIN soporte_tickets t ON t.id = a.ticket_id
         WHERE a.atendido_en IS NULL OR a.atendido_en > now() - interval '30 days'
         ORDER BY (a.atendido_en IS NULL) DESC, a.creado_en ASC
         LIMIT 200`
    );
    return res.json({ exito: true, pedidos: rows.map(publicar) });
});

rutasArrepentimiento.post(
    '/:codigo/atendido',
    autenticar,
    exigirPermiso('soporte.atender'),
    validarRequest({ params: esquemas.codigo }),
    async (req, res) => {
        const { rowCount } = await consultar(
            `UPDATE arrepentimientos SET atendido_en = now(), atendido_por = $1
             WHERE codigo = $2 AND atendido_en IS NULL`,
            [req.usuario.id, req.params.codigo]
        );
        if (rowCount === 0) {
            return res.status(404).json({ exito: false, error: 'El pedido no existe o ya estaba atendido.' });
        }
        return res.json({ exito: true });
    }
);
