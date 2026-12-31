import { listaDeCampos } from '../servicios/perfilesAdmin.js';
import { puedeLlevar, tieneViajeEnCurso } from '../servicios/envios/compatibilidad.js';
import { avisoQueCorresponde, NOMBRES_DOCUMENTO } from '../servicios/documentacionChofer.js';

function pesos(monto, moneda = 'ARS') {
    const prefijo = moneda === 'ARS' ? '$' : `${moneda} `;
    return prefijo + Number(monto).toLocaleString('es-AR', { maximumFractionDigits: 2 });
}

function mensajeDevolucion(p) {
    const monto = pesos(p.monto, p.moneda);
    if (p.duplicadoDe) return `El envío ${p.envioCodigo} se cobró dos veces. Te devolvimos el segundo pago (${monto}) al medio original.`;
    if (p.manual) return `Te devolvimos el pago de ${monto} del envío ${p.envioCodigo} al medio original.`;
    return `El pago de ${monto} llegó cuando el envío ${p.envioCodigo} ya estaba cancelado. Te lo devolvimos al medio original.`;
}

function mensajeCancelacion(p) {
    const inicio = `Cancelaste el envío ${p.envioCodigo}.`;
    if (!p.estabaPago) return inicio;
    if (p.reembolsado) return inicio + ' Te devolvimos el pago al medio original.';
    return inicio + ' La devolución del pago quedó en revisión: te avisamos cuando se acredite.';
}

function mensajeAsignacion(envio, codigo) {
    const nombre = envio?.chofer_nombre || 'Un chofer';
    const vehiculo = envio?.chofer_nombre && envio.vehiculo_nombre ? ` (${envio.vehiculo_nombre})` : '';
    return `${nombre} tomó tu envío ${codigo}${vehiculo} y va camino al retiro.`;
}

const ZONA = 'America/Argentina/Buenos_Aires';
const diaLocal = (fecha) => new Date(fecha).toLocaleDateString('en-CA', { timeZone: ZONA });

export function cuandoVence(venceEn, ahora = new Date()) {
    const dias = Math.round((Date.parse(diaLocal(venceEn)) - Date.parse(diaLocal(ahora))) / 86_400_000);
    if (dias <= 0) return 'hoy';
    if (dias === 1) return 'mañana';
    const fecha = new Date(venceEn).toLocaleDateString('es-AR', { timeZone: ZONA, day: '2-digit', month: '2-digit' });
    return `en ${dias} días (el ${fecha})`;
}

export async function notificar(cliente, { usuarioId, eventoId, tipo, titulo, cuerpo, datos = null }, ctx = null) {
    const { rowCount } = await cliente.query(
        `INSERT INTO notificaciones (usuario_id, evento_id, tipo, titulo, cuerpo, datos)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT ON CONSTRAINT uq_notificacion_evento_usuario DO NOTHING`,
        [usuarioId, eventoId, tipo, titulo, cuerpo, datos ? JSON.stringify(datos) : null]
    );
    if (rowCount && ctx) ctx.push.push({ usuarioId, titulo, cuerpo, datos: { tipo, ...(datos ?? {}) } });
}

async function choferesParaEnvio(cliente, envioCodigo) {
    const { rows } = await cliente.query(
        `SELECT DISTINCT c.usuario_id
         FROM envios e
         JOIN choferes c ON c.vehiculo_id IS NOT NULL
         JOIN vehiculos v ON v.id = c.vehiculo_id
         JOIN usuarios u ON u.id = c.usuario_id AND u.eliminado_en IS NULL AND u.rol = 'chofer'
         JOIN push_tokens t ON t.usuario_id = c.usuario_id
         WHERE e.codigo = $1
           AND ${puedeLlevar('e', 'v')}
           AND NOT ${tieneViajeEnCurso('c.id')}`,
        [envioCodigo]
    );
    return rows.map((r) => r.usuario_id);
}

async function adminsActivos(cliente) {
    const { rows } = await cliente.query(`SELECT id FROM usuarios WHERE rol = 'admin' AND eliminado_en IS NULL`);
    return rows.map((r) => r.id);
}

// Un aviso en cola puede quedar obsoleto por una renovación o al pasar a otra etapa.
async function avisoDocumentoVigente(cliente, p) {
    const etapa = avisoQueCorresponde({ vence_en: p.venceEn });
    if (!etapa || (p.etapa && etapa !== p.etapa) || p.vencido !== (etapa === 'vencido')) return false;
    const { rowCount } = await cliente.query(
        `SELECT 1 FROM documentos_chofer d
         JOIN choferes c ON c.id = d.chofer_id
         JOIN usuarios u ON u.id = c.usuario_id
         WHERE u.id = $1 AND u.eliminado_en IS NULL AND d.tipo = $2 AND d.vence_en = $3::date
           AND ($4::text IS NULL OR EXTRACT(EPOCH FROM d.actualizado_en)::text = $4)
         FOR SHARE OF d`,
        [p.usuarioId, p.tipoDocumento, p.venceEn, p.version ?? null]
    );
    return rowCount > 0;
}

export const MANEJADORES = {
    async 'pago.aprobado'(cliente, evento, ctx) {
        const p = evento.payload;
        await notificar(cliente, {
            usuarioId: p.clienteId,
            eventoId: evento.id,
            tipo: evento.event_type,
            titulo: 'Pago aprobado',
            cuerpo: `Recibimos ${pesos(p.monto, p.moneda)} por el envío ${p.envioCodigo}. Comprobante ${p.comprobante}. Ya lo estamos ofreciendo a los choferes.`,
            datos: { envioCodigo: p.envioCodigo, pagoCodigo: p.pagoCodigo },
        }, ctx);
        for (const usuarioId of await choferesParaEnvio(cliente, p.envioCodigo)) {
            ctx?.push.push({
                usuarioId,
                titulo: 'Nuevo envío disponible',
                cuerpo: `Hay un envío para tomar (${p.envioCodigo}). Abrí la app para ver la oferta antes de que venza.`,
                datos: { tipo: 'oferta.disponible', envioCodigo: p.envioCodigo },
            });
        }
    },

    async 'pago.duplicado'(cliente, evento, ctx) {
        const p = evento.payload;
        for (const adminId of await adminsActivos(cliente)) {
            await notificar(cliente, {
                usuarioId: adminId,
                eventoId: evento.id,
                tipo: evento.event_type,
                titulo: 'Pago duplicado para devolver',
                cuerpo: `El pago ${p.pagoCodigo} (${pesos(p.monto, p.moneda)}) se aprobó sobre el envío ${p.envioCodigo}, que ya estaba pago con ${p.duplicadoDe}. Se devuelve automáticamente; si no se puede, te avisamos.`,
                datos: { envioCodigo: p.envioCodigo, pagoCodigo: p.pagoCodigo },
            }, ctx);
        }
    },

    // Un aviso por conversación: si el destinatario todavía no leyó el aviso
    // anterior del mismo envío, se actualiza ese en lugar de sumar otro a la
    // bandeja. El push sale igual con cada mensaje.
    async 'envio.mensaje'(cliente, evento, ctx) {
        const p = evento.payload;
        const titulo = p.autorRol === 'cliente' ? 'Mensaje del cliente' : 'Mensaje de tu chofer';
        const cuerpo = `${p.envioCodigo}: ${p.vista}`;
        const datos = { envioCodigo: p.envioCodigo, chat: true };
        const previo = await cliente.query(
            `UPDATE notificaciones SET cuerpo = $3, creada_en = now(), evento_id = $4
             WHERE id = (
                 SELECT id FROM notificaciones
                 WHERE usuario_id = $1 AND tipo = 'envio.mensaje' AND leida_en IS NULL AND datos->>'envioCodigo' = $2
                 ORDER BY creada_en DESC LIMIT 1
             )`,
            [p.destinatarioId, p.envioCodigo, cuerpo, evento.id]
        );
        if (previo.rowCount) {
            ctx?.push.push({ usuarioId: p.destinatarioId, titulo, cuerpo, datos: { tipo: evento.event_type, ...datos } });
            return;
        }
        await notificar(cliente, { usuarioId: p.destinatarioId, eventoId: evento.id, tipo: evento.event_type, titulo, cuerpo, datos }, ctx);
    },

    async 'pago.devuelto'(cliente, evento, ctx) {
        const p = evento.payload;
        await notificar(cliente, {
            usuarioId: p.clienteId,
            eventoId: evento.id,
            tipo: evento.event_type,
            titulo: 'Te devolvimos un pago',
            cuerpo: mensajeDevolucion(p),
            datos: { envioCodigo: p.envioCodigo, pagoCodigo: p.pagoCodigo },
        }, ctx);
    },

    async 'pago.devolucion_fallida'(cliente, evento, ctx) {
        const p = evento.payload;
        for (const adminId of await adminsActivos(cliente)) {
            await notificar(cliente, {
                usuarioId: adminId,
                eventoId: evento.id,
                tipo: evento.event_type,
                titulo: 'Devolución para hacer a mano',
                cuerpo: `No se pudo devolver solo el pago ${p.pagoCodigo} (${pesos(p.monto, p.moneda)}) del envío ${p.envioCodigo}: ${p.motivo}.`,
                datos: { envioCodigo: p.envioCodigo, pagoCodigo: p.pagoCodigo },
            }, ctx);
        }
    },

    async 'envio.cancelado_sin_chofer'(cliente, evento, ctx) {
        const p = evento.payload;
        await notificar(cliente, {
            usuarioId: p.clienteId,
            eventoId: evento.id,
            tipo: evento.event_type,
            titulo: 'Envío cancelado',
            cuerpo: p.reembolsado
                ? `Ningún chofer tomó el envío ${p.envioCodigo} a tiempo. Te devolvimos el pago al medio original.`
                : `Ningún chofer tomó el envío ${p.envioCodigo} a tiempo. La devolución del pago quedó en revisión: te avisamos cuando se acredite.`,
            datos: { envioCodigo: p.envioCodigo },
        }, ctx);
    },

    async 'envio.cancelado_por_cliente'(cliente, evento, ctx) {
        const p = evento.payload;
        await notificar(cliente, {
            usuarioId: p.clienteId,
            eventoId: evento.id,
            tipo: evento.event_type,
            titulo: 'Envío cancelado',
            cuerpo: mensajeCancelacion(p),
            datos: { envioCodigo: p.envioCodigo },
        }, ctx);
    },

    async 'envio.cancelado_por_equipo'(cliente, evento, ctx) {
        const p = evento.payload;
        let devolucion = '';
        if (p.estabaPago) {
            devolucion = p.reembolsado
                ? ' Te devolvimos el pago al medio original.'
                : ' La devolución del pago quedó en revisión: te avisamos cuando se acredite.';
        }
        await notificar(cliente, {
            usuarioId: p.clienteId,
            eventoId: evento.id,
            tipo: evento.event_type,
            titulo: 'Envío cancelado',
            cuerpo: `Cancelamos el envío ${p.envioCodigo}. Motivo: ${p.motivo}.${devolucion}`,
            datos: { envioCodigo: p.envioCodigo },
        }, ctx);
        if (!p.choferId) return;
        const { rows } = await cliente.query('SELECT usuario_id FROM choferes WHERE id = $1', [p.choferId]);
        if (!rows[0]) return;
        await notificar(cliente, {
            usuarioId: rows[0].usuario_id,
            eventoId: evento.id,
            tipo: evento.event_type,
            titulo: 'Viaje cancelado',
            cuerpo: `Logitrak canceló el viaje del envío ${p.envioCodigo}. Motivo: ${p.motivo}. Ya no tenés que hacer la entrega.`,
            datos: { envioCodigo: p.envioCodigo },
        }, ctx);
    },

    async 'envio.valorado'(cliente, evento, ctx) {
        const p = evento.payload;
        const { rows } = await cliente.query('SELECT usuario_id FROM choferes WHERE id = $1', [p.choferId]);
        if (!rows[0]) return;
        const estrellas = p.puntaje === 1 ? '1 estrella' : `${p.puntaje} estrellas`;
        await notificar(cliente, {
            usuarioId: rows[0].usuario_id,
            eventoId: evento.id,
            tipo: evento.event_type,
            titulo: 'Te calificaron',
            cuerpo: `Recibiste ${estrellas} por el envío ${p.envioCodigo}.${p.conComentario ? ' El cliente dejó un comentario.' : ''}`,
            datos: { envioCodigo: p.envioCodigo },
        }, ctx);
    },

    // Cambios en la verificación en dos pasos: siempre se avisa, por si no lo
    // hizo el titular.
    async 'usuario.doble_factor'(cliente, evento, ctx) {
        const p = evento.payload;
        const textos = {
            activado: ['Activaste la verificación en dos pasos', 'Desde ahora, para ingresar te vamos a pedir el código de tu app autenticadora. Guardá los códigos de respaldo en un lugar seguro.'],
            desactivado: ['Desactivaste la verificación en dos pasos', 'Para ingresar ya no te vamos a pedir el código. Si no fuiste vos, cambiá tu contraseña y avisá al administrador.'],
            acceso_respaldo: ['Se usó un código de respaldo para ingresar', 'Ese código ya no sirve. Si no fuiste vos, cambiá tu contraseña y avisá al administrador.'],
            codigos_renovados: ['Se renovaron tus códigos de respaldo', 'Los códigos anteriores ya no sirven. Si no fuiste vos, cambiá tu contraseña y avisá al administrador.'],
            restablecido: ['Un administrador restableció tu verificación en dos pasos', 'Ya no te vamos a pedir el código al ingresar. Volvé a activarla desde Mi Perfil. Si no lo pediste, avisá al administrador.'],
        };
        const [titulo, cuerpo] = textos[p.accion] ?? textos.desactivado;
        await notificar(cliente, { usuarioId: p.usuarioId, eventoId: evento.id, tipo: evento.event_type, titulo, cuerpo }, ctx);
    },

    async 'usuario.datos_editados'(cliente, evento, ctx) {
        const p = evento.payload;
        await notificar(cliente, {
            usuarioId: p.usuarioId,
            eventoId: evento.id,
            tipo: evento.event_type,
            titulo: 'Actualizamos tus datos',
            cuerpo: `Un administrador de Logitrak actualizó tu ${listaDeCampos(p.campos)}. Si no lo pediste, escribinos desde Soporte.`,
        }, ctx);
    },

    async 'pago.sobre_envio_cancelado'(cliente, evento, ctx) {
        const p = evento.payload;
        for (const adminId of await adminsActivos(cliente)) {
            await notificar(cliente, {
                usuarioId: adminId,
                eventoId: evento.id,
                tipo: evento.event_type,
                titulo: 'Pago para devolver',
                cuerpo: `El pago ${p.pagoCodigo} (${pesos(p.monto, p.moneda)}) se aprobó sobre el envío ${p.envioCodigo}, que ya estaba cancelado. Se devuelve automáticamente; si no se puede, te avisamos.`,
                datos: { envioCodigo: p.envioCodigo, pagoCodigo: p.pagoCodigo },
            }, ctx);
        }
    },

    async 'envio.eliminado_sin_pago'(cliente, evento, ctx) {
        const p = evento.payload;
        await notificar(cliente, {
            usuarioId: p.clienteId,
            eventoId: evento.id,
            tipo: evento.event_type,
            titulo: 'Pedido sin pagar eliminado',
            cuerpo: `El pedido ${p.envioCodigo} no se pagó dentro de los ${p.minutos} minutos y se eliminó. Si todavía lo necesitás, volvé a cotizarlo.`,
            datos: { envioCodigo: p.envioCodigo },
        }, ctx);
    },

    async 'envio.asignado'(cliente, evento, ctx) {
        const p = evento.payload;
        const { rows } = await cliente.query('SELECT chofer_nombre, vehiculo_nombre FROM envios WHERE codigo = $1', [p.envioCodigo]);
        const e = rows[0];
        await notificar(cliente, {
            usuarioId: p.clienteId,
            eventoId: evento.id,
            tipo: evento.event_type,
            titulo: 'Chofer asignado',
            cuerpo: mensajeAsignacion(e, p.envioCodigo),
            datos: { envioCodigo: p.envioCodigo },
        }, ctx);
    },

    async 'envio.entregado'(cliente, evento, ctx) {
        const p = evento.payload;
        await notificar(cliente, {
            usuarioId: p.clienteId,
            eventoId: evento.id,
            tipo: evento.event_type,
            titulo: 'Envío entregado',
            cuerpo: `El envío ${p.envioCodigo} se entregó con el PIN del receptor. En el detalle está la foto de comprobante.`,
            datos: { envioCodigo: p.envioCodigo },
        }, ctx);
    },

    async 'cupon.acreditado'(cliente, evento, ctx) {
        const p = evento.payload;
        await notificar(cliente, {
            usuarioId: p.clienteId,
            eventoId: evento.id,
            tipo: evento.event_type,
            titulo: 'Te acreditamos un cupón',
            cuerpo: `El envío ${p.envioCodigo} superó el plazo comprometido. Tenés un cupón del ${p.descuentoPct} % en tu perfil.`,
            datos: { envioCodigo: p.envioCodigo, cuponCodigo: p.cuponCodigo },
        }, ctx);
    },

    async 'cupon.por_vencer'(cliente, evento, ctx) {
        const p = evento.payload;
        const { rows } = await cliente.query(
            `SELECT 1 FROM cupones c JOIN usuarios u ON u.id = c.cliente_id
             WHERE c.codigo = $1 AND c.estado = 'activo' AND c.vence_en > now() AND u.eliminado_en IS NULL`,
            [p.cuponCodigo]
        );
        if (!rows[0]) return;
        await notificar(cliente, {
            usuarioId: p.clienteId,
            eventoId: evento.id,
            tipo: evento.event_type,
            titulo: 'Tu cupón está por vencer',
            cuerpo: `El cupón ${p.cuponCodigo} del ${p.descuentoPct} % vence ${cuandoVence(p.venceEn)}. Usalo en tu próximo envío.`,
            datos: { cuponCodigo: p.cuponCodigo },
        }, ctx);
    },
    async 'chofer.documento_revisado'(cliente, evento, ctx) {
        const p = evento.payload;
        const nombre = NOMBRES_DOCUMENTO[p.tipoDocumento] ?? 'Documento';
        await notificar(cliente, {
            usuarioId: p.usuarioId,
            eventoId: evento.id,
            tipo: evento.event_type,
            titulo: p.aprobado ? 'Documento aprobado' : 'Revisá tu documentación',
            cuerpo: p.aprobado
                ? `El equipo aprobó tu documento: ${nombre}.`
                : `El equipo rechazó tu documento (${nombre}): ${p.motivo} Cargalo de nuevo desde Mi documentación.`,
            datos: { tipoDocumento: p.tipoDocumento },
        }, ctx);
    },

    async 'chofer.documento_por_vencer'(cliente, evento, ctx) {
        const p = evento.payload;
        if (!(await avisoDocumentoVigente(cliente, p))) return;
        const nombre = NOMBRES_DOCUMENTO[p.tipoDocumento] ?? 'Documento';
        const mediodia = p.venceEn + 'T12:00:00-03:00';
        await notificar(cliente, {
            usuarioId: p.usuarioId,
            eventoId: evento.id,
            tipo: evento.event_type,
            titulo: p.vencido ? 'Tenés un documento vencido' : 'Un documento está por vencer',
            cuerpo: p.vencido
                ? `Venció tu documento (${nombre}). Hasta que cargues el nuevo no vas a recibir envíos.`
                : `Tu documento (${nombre}) vence ${cuandoVence(mediodia)}. Renovalo y cargalo en Mi documentación para seguir recibiendo envíos.`,
            datos: { tipoDocumento: p.tipoDocumento },
        }, ctx);
    },
};
