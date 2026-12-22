import { z } from 'zod';
import { booleanoOpcional, textoOpcional, textoRequerido } from './comunes.js';
import { CATEGORIAS_LICENCIA, normalizarPatente, patenteValida } from '../servicios/documentacionChofer.js';
import { cuitValido } from '../servicios/pagos/datosBancarios.js';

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

// Documentación del chofer y del vehículo: un esquema por tipo de documento.
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const fecha = (mensaje) => z.string({ error: mensaje }).trim().regex(FECHA, mensaje);
const foto = z.string({ error: 'Subí una foto del documento.' }).min(100, 'Subí una foto del documento.').max(IMAGEN_MAX, 'La foto es demasiado pesada.');
const fotoOpcional = textoOpcional(IMAGEN_MAX, 'La foto es demasiado pesada.');

export const documentosChofer = {
    licencia: z.object({
        categoria: z.enum(CATEGORIAS_LICENCIA, { error: 'Elegí la categoría de tu licencia.' }),
        venceEn: fecha('Ingresá el vencimiento de tu licencia.'),
        fotoBase64: foto,
    }),
    cedula: z.object({
        patente: z
            .string({ error: 'Ingresá la patente del vehículo.' })
            .transform(normalizarPatente)
            .refine(patenteValida, 'La patente no es válida: por ejemplo AB123CD o ABC123.'),
        marcaModelo: textoRequerido(80, 'Ingresá la marca y el modelo del vehículo.', { min: 2 }),
        anio: z.preprocess(
            (v) => (typeof v === 'string' ? Number(v) : v),
            z.number({ error: 'Ingresá el año del vehículo.' }).int('Ingresá el año del vehículo.')
                .min(1980, 'El año del vehículo no es válido.').max(new Date().getFullYear() + 1, 'El año del vehículo no es válido.')
        ),
        fotoBase64: foto,
    }),
    seguro: z.object({
        aseguradora: textoRequerido(80, 'Ingresá la aseguradora.', { min: 2 }),
        poliza: textoRequerido(40, 'Ingresá el número de póliza.', { min: 3 }),
        venceEn: fecha('Ingresá el vencimiento del seguro.'),
        usoComercial: z.literal(true, { error: 'El seguro tiene que cubrir el uso comercial o el transporte de mercadería.' }),
        fotoBase64: foto,
    }),
    vtv: z
        .object({
            exenta: booleanoOpcional('El dato de la VTV no es válido.'),
            venceEn: fecha('Ingresá el vencimiento de la VTV o RTO.').optional(),
            fotoBase64: fotoOpcional,
        })
        .refine((d) => d.exenta || (d.venceEn && d.fotoBase64), {
            message: 'Ingresá el vencimiento y subí la foto de la VTV o RTO.',
        }),
    antecedentes: z.object({
        emitidoEn: fecha('Ingresá la fecha de emisión del certificado.'),
        fotoBase64: foto,
    }),
    arca: z.object({
        cuit: z
            .string({ error: 'Ingresá tu CUIT.' })
            .transform((v) => v.replace(/\D/g, ''))
            .refine(cuitValido, 'El CUIT no es válido.'),
        condicion: z.enum(['monotributo', 'responsable_inscripto'], { error: 'Elegí tu condición en ARCA.' }),
        fotoBase64: foto,
    }),
};

export const revisionDocumento = z
    .object({
        aprobado: z.boolean({ error: 'Indicá si el documento se aprueba.' }),
        motivo: textoOpcional(300, 'El motivo no puede superar los 300 caracteres.'),
    })
    .refine((d) => d.aprobado || (d.motivo && d.motivo.length >= 5), {
        message: 'Contale al chofer por qué se rechaza el documento.',
        path: ['motivo'],
    });
