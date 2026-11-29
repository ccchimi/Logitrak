import { z } from 'zod';
import { booleanoOpcional, textoOpcional, textoRequerido } from './comunes.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DNI_INVALIDO = 'El DNI debe tener 7 u 8 dígitos, sin puntos.';
const TELEFONO_INVALIDO = 'Ingresá un teléfono válido.';

const IMAGEN_MAX = 14_000_000;

export const postulacion = z.object({
    nombreCompleto: textoRequerido(120, 'Ingresá tu nombre completo como figura en el DNI.', {
        min: 5,
        mensajeLargo: 'El nombre no puede superar los 120 caracteres.',
    }),
    email: z.string({ error: 'Ingresá un email válido.' }).trim().toLowerCase().max(120).regex(EMAIL, 'Ingresá un email válido.'),
    telefono: z
        .string({ error: TELEFONO_INVALIDO })
        .trim()
        .max(30, TELEFONO_INVALIDO)
        .refine((t) => t.replace(/\D/g, '').length >= 8, TELEFONO_INVALIDO),
    domicilio: textoRequerido(200, 'Ingresá tu domicilio de residencia completo.', {
        min: 6,
        mensajeLargo: 'El domicilio no puede superar los 200 caracteres.',
    }),
    dni: z.preprocess(
        (v) => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\D/g, '') : v),
        z.string({ error: DNI_INVALIDO }).regex(/^\d{7,8}$/, DNI_INVALIDO)
    ),
    vehiculoId: textoRequerido(20, 'Elegí el vehículo con el que vas a trabajar.'),
    escaneoFacialOk: booleanoOpcional('El resultado del escaneo facial no es válido.'),
    livenessOk: booleanoOpcional('El resultado de la prueba de vida no es válido.'),
    dniEscaneado: textoOpcional(5000, 'Los datos leídos del DNI no son válidos.'),
    selfieBase64: textoOpcional(IMAGEN_MAX, 'La selfie es demasiado pesada.'),
    dniFrenteBase64: textoOpcional(IMAGEN_MAX, 'La foto del DNI es demasiado pesada.'),
});

// Escaneo del DNI desde el teléfono (pendiente #3).
export const traspasoNuevo = z.object({
    nombreCompleto: postulacion.shape.nombreCompleto,
    dni: postulacion.shape.dni,
    // Dirección de la Web App que abrió la computadora: el QR apunta ahí.
    urlBase: z.string({ error: 'Falta la dirección de la aplicación.' }).trim().max(300).url('La dirección de la aplicación no es válida.'),
});

export const resultadoTraspaso = z.object({
    dniEscaneado: textoRequerido(5000, 'Falta el código leído del DNI.'),
    selfieBase64: textoOpcional(IMAGEN_MAX, 'La selfie es demasiado pesada.'),
    dniFrenteBase64: textoOpcional(IMAGEN_MAX, 'La foto del DNI es demasiado pesada.'),
    livenessOk: booleanoOpcional('El resultado de la prueba de vida no es válido.'),
});
