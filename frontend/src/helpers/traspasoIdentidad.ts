// Partes puras del escaneo del DNI desde el teléfono (pendiente #3).
import { parsearDniPdf417 } from '../services/dniService';
import type { ResultadoEscaneo } from '../components/EscanerIdentidad';
import type { EstadoTraspaso, ResultadoTraspaso } from '../services/traspasoIdentidadService';

export const PARAMETRO_ESCANEO = 'escanear';

/** Dirección de la Web App sin código ni ancla, para armar el QR. */
export function urlBaseDeLaApp(ubicacion: { origin: string; pathname: string }): string {
    return `${ubicacion.origin}${ubicacion.pathname}`;
}

/** El código si la Web App se abrió desde el QR (…?escanear=código), o null. */
export function codigoDeEscaneo(busqueda: string): string | null {
    const codigo = new URLSearchParams(busqueda).get(PARAMETRO_ESCANEO)?.trim();
    return codigo && /^[\w-]{20,100}$/.test(codigo) ? codigo : null;
}

/** Texto para la computadora según en qué va el teléfono. */
export function textoDelEstado(estado: EstadoTraspaso): string {
    switch (estado) {
        case 'pendiente':
            return 'Escaneá el código con la cámara del teléfono.';
        case 'abierto':
            return 'Seguí en el teléfono: escaneá el DNI y sacate la selfie.';
        case 'completado':
        case 'usado':
            return 'Listo, recibimos la verificación del teléfono.';
        case 'vencido':
            return 'El código venció. Generá uno nuevo.';
        default:
            return 'El código ya no sirve. Generá uno nuevo.';
    }
}

/** El resultado del teléfono con la forma que usa la postulación. Null si no se puede leer el DNI. */
export function escaneoDesdeTraspaso(r: ResultadoTraspaso): ResultadoEscaneo | null {
    const datos = parsearDniPdf417(r.dniEscaneado);
    if (!datos) return null;
    return {
        dniEscaneado: r.dniEscaneado,
        datos,
        selfieBase64: r.selfieBase64,
        dniFrenteBase64: r.dniFrenteBase64,
        livenessOk: r.livenessOk,
    };
}
