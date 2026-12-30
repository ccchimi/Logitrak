import { Router } from 'express';
import { consultar } from '../db/pool.js';
import { autenticar, exigirRol } from '../middleware/auth.js';
import { cotizarConDistanciaPorCalle, cotizarEnServidor, revalidarCargaGuardada } from '../servicios/cotizador/index.js';
import { tarifarioActual } from './tarifas.js';
import { verificarUnidad } from '../servicios/envios/compatibilidad.js';
import { limiteCotizaciones } from '../middleware/limites.js';
import { validarRequest } from '../middleware/validar.js';
import { guardarCotizacion } from '../esquemas/envios.js';
import { registrarError } from '../observabilidad/logger.js';
import { tienePermiso } from '../middleware/permisos.js';

export const rutasCotizaciones = Router();

function num(v) {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
}

function publicar(fila) {
    return {
        id: fila.id,
        codigo: fila.codigo,
        origen: fila.origen,
        destino: fila.destino,
        descripcionCarga: fila.descripcion_carga,
        categoriaCarga: fila.categoria_carga,
        pesoKg: num(fila.peso_kg),
        bultos: fila.bultos,
        vehiculoId: fila.vehiculo_id,
        vehiculoNombre: fila.vehiculo_nombre,
        distanciaKm: num(fila.distancia_km),
        precio: num(fila.precio),
        moneda: fila.moneda,
        confianza: fila.confianza,
        puntajeConfianza: fila.puntaje_confianza,
        validezMin: fila.validez_min,
        estado: fila.estado,
        emitidaEn: fila.emitida_en,
    };
}

function mismaSolicitud(fila, c, b) {
    return fila.origen === c.origen.textoNormalizado && fila.destino === c.destino.textoNormalizado
        && fila.descripcion_carga === c.carga.descripcion && num(fila.peso_kg) === c.pesoRealKg
        && fila.bultos === (b.bultos ?? 1)
        && ['largo', 'ancho', 'alto'].every(lado => num(fila[lado + '_cm']) === (b[lado + 'Cm'] ?? 0))
        && num(fila.valor_declarado) === (b.valorDeclarado ?? 0);
}

const validarCotizacion = validarRequest({ body: guardarCotizacion });

rutasCotizaciones.post('/', limiteCotizaciones, autenticar, exigirRol('cliente', 'chofer', 'admin'), validarCotizacion, async (req, res) => {
    const b = req.body;
    const { codigo } = b;

    const instante = new Date();
    const previa = cotizarEnServidor(b, instante);
    if (!previa.exito) return res.status(422).json({ exito: false, error: previa.motivo, problemas: previa.problemas });
    const tarifario = await tarifarioActual();
    const calculo = await cotizarConDistanciaPorCalle(b, instante, tarifario);
    if (!calculo.exito) {
        return res.status(422).json({ exito: false, error: calculo.motivo, problemas: calculo.problemas });
    }
    const c = calculo.cotizacion;
    c.id = codigo;

    try {
        const incompatible = await verificarUnidad(consultar, c, b.bultos ?? 1, b);
        if (incompatible) return res.status(422).json(incompatible);
        const { rows } = await consultar(
            `INSERT INTO cotizaciones
                 (codigo, cliente_id, origen, destino, descripcion_carga, categoria_carga,
                  peso_kg, peso_facturable_kg, bultos, largo_cm, ancho_cm, alto_cm,
                  valor_declarado, vehiculo_id, vehiculo_nombre, distancia_km,
                  distancia_estimada, precio, moneda, confianza, puntaje_confianza,
                  validez_min, detalle, tarifario)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,
                     $19,$20,$21,$22,$23,$24)
             ON CONFLICT (codigo) DO NOTHING
             RETURNING *`,
            [
                codigo, req.usuario.id,
                c.origen.textoNormalizado || c.origen.textoOriginal,
                c.destino.textoNormalizado || c.destino.textoOriginal,
                c.carga.descripcion, c.carga.categoria,
                c.pesoRealKg, c.pesoFacturableKg, b.bultos ?? 1,
                num(b.largoCm), num(b.anchoCm), num(b.altoCm), num(b.valorDeclarado),
                c.vehiculo.id, c.vehiculo.nombre,
                c.distanciaKm, c.distanciaEstimada,
                c.precio, c.moneda, c.confianza, c.puntajeConfianza,
                c.validezMin, JSON.stringify(c), JSON.stringify(tarifario),
            ]
        );

        const fila = rows[0]
            ?? (await consultar('SELECT * FROM cotizaciones WHERE codigo = $1', [codigo])).rows[0];

        if (fila.cliente_id !== req.usuario.id) {
            return res.status(409).json({ exito: false, error: 'Ese código de cotización ya está en uso.' });
        }

        if (!rows[0] && (!mismaSolicitud(fila, c, b) || !revalidarCargaGuardada(fila).exito)) {
            return res.status(409).json({ exito: false, error: 'La cotización guardada no coincide. Volvé a cotizar.' });
        }
        const precioCliente = num(b.precio);
        return res.status(201).json({
            exito: true,
            cotizacion: publicar(fila),
            calculo: fila.detalle,
            precioAjustado: precioCliente !== null && precioCliente !== num(fila.precio),
        });
    } catch (e) {
        registrarError(e, 'No se pudo guardar la cotización');
        return res.status(500).json({ exito: false, error: 'No se pudo guardar la cotización.' });
    }
});

rutasCotizaciones.get('/', autenticar, async (req, res) => {
    const verTodas = tienePermiso(req.usuario, 'cotizaciones.ver_todas');
    const { rows } = await consultar(
        verTodas
            ? 'SELECT * FROM cotizaciones ORDER BY emitida_en DESC LIMIT 100'
            : 'SELECT * FROM cotizaciones WHERE cliente_id = $1 ORDER BY emitida_en DESC LIMIT 100',
        verTodas ? [] : [req.usuario.id]
    );
    return res.json({ exito: true, cotizaciones: rows.map(publicar) });
});
