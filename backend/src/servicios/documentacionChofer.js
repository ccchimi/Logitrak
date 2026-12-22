// Reglas de la documentación del chofer y de su vehículo (pendiente: requisitos
// de la normativa argentina). Son funciones puras: las usan las rutas, la
// consola de ofertas y el trabajo diario que avisa los vencimientos.
//
// Lo que se pide:
// - Licencia de conducir (Ley 24.449, art. 14 a 20) de una categoría que
//   habilite el vehículo: A para la moto, B1 o superior para el utilitario y el
//   furgón, C o E para el camión. Con su vencimiento.
// - Cédula de identificación del vehículo, con la patente, la marca, el modelo
//   y el año.
// - Seguro de responsabilidad civil vigente (Ley 24.449, art. 68), que cubra
//   el uso comercial o el transporte de mercadería.
// - VTV o RTO vigente, salvo un vehículo nuevo que todavía no la tiene que hacer.
// - Certificado de antecedentes penales del Registro Nacional de Reincidencia,
//   de hasta 90 días de emitido. Se renueva cada año.
// - Constancia de inscripción en ARCA (monotributo o responsable inscripto),
//   para facturar lo que cobra.

export const TIPOS_DOCUMENTO = ['licencia', 'cedula', 'seguro', 'vtv', 'antecedentes', 'arca'];

export const NOMBRES_DOCUMENTO = Object.freeze({
    licencia: 'Licencia de conducir',
    cedula: 'Cédula del vehículo',
    seguro: 'Seguro del vehículo',
    vtv: 'VTV o RTO',
    antecedentes: 'Certificado de antecedentes penales',
    arca: 'Constancia de ARCA',
});

export const CATEGORIAS_LICENCIA = ['A', 'B1', 'B2', 'C1', 'C2', 'C3', 'D1', 'D2', 'D3', 'E1', 'E2'];

// Categorías que habilitan cada vehículo de la flota. Las clases superiores
// incluyen a las inferiores (por ejemplo, la C habilita lo de la B1); la moto
// solo se maneja con la A.
const HABILITA = Object.freeze({
    moto: ['A'],
    utilitario: ['B1', 'B2', 'C1', 'C2', 'C3', 'D1', 'D2', 'D3', 'E1', 'E2'],
    furgon: ['B1', 'B2', 'C1', 'C2', 'C3', 'D1', 'D2', 'D3', 'E1', 'E2'],
    camion: ['C1', 'C2', 'C3', 'E1', 'E2'],
});

export const DIAS_ANTECEDENTES = 90;
export const DIAS_AVISO = [30, 7];
// La VTV no se exige a un vehículo de hasta 3 años (el plazo exacto depende de
// la jurisdicción; el equipo lo revisa).
export const ANIOS_SIN_VTV = 3;

export function categoriaHabilita(vehiculoId, categoria) {
    const lista = HABILITA[vehiculoId];
    return Boolean(lista && lista.includes(categoria));
}

export function categoriasPara(vehiculoId) {
    return HABILITA[vehiculoId] ? [...HABILITA[vehiculoId]] : [];
}

// Patentes argentinas: autos ABC123 (1995) y AB123CD (Mercosur, 2016); motos
// 123ABC (1995) y A123BCD (Mercosur).
const PATENTES = [/^[A-Z]{3}\d{3}$/, /^[A-Z]{2}\d{3}[A-Z]{2}$/, /^\d{3}[A-Z]{3}$/, /^[A-Z]\d{3}[A-Z]{3}$/];

export function normalizarPatente(texto) {
    return String(texto ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function patenteValida(texto) {
    const p = normalizarPatente(texto);
    return PATENTES.some((re) => re.test(p));
}

/** La fecha de hoy en la Argentina, como 'AAAA-MM-DD'. */
export function hoyArgentina(ahora = new Date()) {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Argentina/Buenos_Aires',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(ahora);
}

export function fechaValida(texto) {
    if (typeof texto !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
    const d = new Date(`${texto}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texto;
}

export function sumarDias(fecha, dias) {
    const d = new Date(`${fecha}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + dias);
    return d.toISOString().slice(0, 10);
}

export function diasEntre(desde, hasta) {
    return Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86_400_000);
}

const aTexto = (f) => (f instanceof Date ? f.toISOString().slice(0, 10) : f ?? null);

function problemaDeLicencia(datos, vehiculoId) {
    if (!vehiculoId || categoriaHabilita(vehiculoId, datos.categoria)) return null;
    if (vehiculoId === 'moto') return 'Para la moto necesitás una licencia de clase A.';
    const minimas = categoriasPara(vehiculoId).slice(0, 3).join(', ');
    return `Tu licencia ${datos.categoria} no habilita el vehículo que elegiste. Necesitás ${minimas} o superior.`;
}

function problemaDeAntecedentes(datos, hoy) {
    if (!fechaValida(datos.emitidoEn)) return 'La fecha de emisión no es válida.';
    if (datos.emitidoEn > hoy) return 'La fecha de emisión no puede ser futura.';
    if (diasEntre(datos.emitidoEn, hoy) > DIAS_ANTECEDENTES) {
        return `El certificado tiene que tener menos de ${DIAS_ANTECEDENTES} días de emitido.`;
    }
    return null;
}

function problemaDeVencimiento(venceEn, hoy) {
    if (venceEn === undefined || venceEn === null) return null;
    if (!fechaValida(venceEn)) return 'La fecha de vencimiento no es válida.';
    if (venceEn <= hoy) return 'El documento está vencido: cargá uno vigente.';
    return null;
}

/**
 * Revisa los datos de un documento antes de guardarlo. Devuelve el mensaje
 * del primer problema, o null si está bien.
 */
export function problemaDelDocumento(tipo, datos, { vehiculoId = null, hoy = hoyArgentina() } = {}) {
    const vencimiento = problemaDeVencimiento(datos.venceEn, hoy);
    if (vencimiento) return vencimiento;
    if (tipo === 'licencia') return problemaDeLicencia(datos, vehiculoId);
    if (tipo === 'antecedentes') return problemaDeAntecedentes(datos, hoy);
    if (tipo === 'vtv' && !datos.exenta && !datos.venceEn) return 'Ingresá el vencimiento de la VTV o RTO.';
    return null;
}

/** La VTV se puede marcar como no obligatoria solo si el vehículo es nuevo. */
export function puedeEximirVtv(anio, hoy = hoyArgentina()) {
    const actual = Number(hoy.slice(0, 4));
    return Number.isInteger(anio) && anio >= actual - ANIOS_SIN_VTV;
}

/** Vencimiento que se guarda para cada documento. */
export function vencimientoDe(tipo, datos) {
    if (tipo === 'antecedentes') return sumarDias(datos.emitidoEn, 365);
    if (tipo === 'vtv' && datos.exenta) return null;
    if (tipo === 'licencia' || tipo === 'seguro' || tipo === 'vtv') return datos.venceEn ?? null;
    return null;
}

/**
 * Estado de la documentación completa de un chofer.
 * documentos: filas con { tipo, estado, vence_en, motivo_rechazo }.
 */
export function estadoDocumentacion(documentos, { obligatoria = true, hoy = hoyArgentina() } = {}) {
    const porTipo = new Map(documentos.map((d) => [d.tipo, d]));
    const faltantes = TIPOS_DOCUMENTO.filter((t) => !porTipo.has(t));
    const vencidos = [];
    const porVencer = [];
    const rechazados = [];
    const pendientes = [];
    for (const d of documentos) {
        const vence = aTexto(d.vence_en);
        if (vence && vence <= hoy) vencidos.push(d.tipo);
        else if (vence && diasEntre(hoy, vence) <= DIAS_AVISO[0]) porVencer.push(d.tipo);
        if (d.estado === 'rechazado') rechazados.push(d.tipo);
        if (d.estado === 'pendiente') pendientes.push(d.tipo);
    }

    let bloqueo = null;
    if (vencidos.length) bloqueo = `Tenés documentación vencida (${vencidos.map((t) => NOMBRES_DOCUMENTO[t]).join(', ')}): cargá la nueva para volver a recibir envíos.`;
    else if (rechazados.length) bloqueo = `El equipo rechazó un documento (${NOMBRES_DOCUMENTO[rechazados[0]]}): cargalo de nuevo para volver a recibir envíos.`;
    else if (obligatoria && faltantes.length) bloqueo = 'Completá tu documentación para empezar a recibir envíos.';

    return {
        completa: faltantes.length === 0,
        faltantes,
        vencidos,
        porVencer,
        rechazados,
        pendientes,
        puedeTrabajar: bloqueo === null,
        bloqueo,
    };
}

/** Qué aviso corresponde mandar por un documento, o null. */
export function avisoQueCorresponde(doc, hoy = hoyArgentina()) {
    const vence = aTexto(doc.vence_en);
    if (!vence) return null;
    const dias = diasEntre(hoy, vence);
    if (dias <= 0) return doc.aviso_vencido_en ? null : 'vencido';
    if (dias <= DIAS_AVISO[1]) return doc.aviso_7_en ? null : '7';
    if (dias <= DIAS_AVISO[0]) return doc.aviso_30_en || doc.aviso_7_en ? null : '30';
    return null;
}
