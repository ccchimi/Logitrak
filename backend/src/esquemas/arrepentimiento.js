import { z } from 'zod';
import { textoOpcional, textoRequerido } from './comunes.js';

export const pedido = z.object({
    nombre: textoRequerido(120, 'Ingresá tu nombre y apellido.', {
        min: 3,
        mensajeLargo: 'El nombre no puede superar los 120 caracteres.',
    }),
    contacto: textoRequerido(120, 'Dejanos un email o un teléfono para contactarte.', {
        min: 6,
        mensajeLargo: 'El contacto no puede superar los 120 caracteres.',
    }),
    codigoEnvio: z.preprocess(
        (v) => (v === null || v === '' ? undefined : v),
        z
            .string({ error: 'El código del envío tiene la forma TRK-2026-000123.' })
            .trim()
            .toUpperCase()
            .regex(/^TRK-\d{4}-\d{6}$/, 'El código del envío tiene la forma TRK-2026-000123.')
            .optional()
    ),
    detalle: textoOpcional(1000, 'El comentario no puede superar los 1000 caracteres.'),
});

export const codigo = z.object({
    codigo: z.string().regex(/^ARR-\d{4}-\d{6}$/, 'Código inválido.'),
});
