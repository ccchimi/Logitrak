// Documentación del chofer y del vehículo: las mismas reglas que valida el
// servidor (backend/src/servicios/documentacionChofer.js), para avisar antes
// de enviar.
import { cuitValido, soloDigitos } from "./datosBancarios";

export type TipoDocumento = "licencia" | "cedula" | "seguro" | "vtv" | "antecedentes" | "arca";

export const TIPOS_DOCUMENTO: TipoDocumento[] = ["licencia", "cedula", "seguro", "vtv", "antecedentes", "arca"];

export const DOCUMENTOS: Record<TipoDocumento, { nombre: string; detalle: string }> = {
  licencia: {
    nombre: "Licencia de conducir",
    detalle: "Vigente y de la categoría que habilita tu vehículo (Ley 24.449).",
  },
  cedula: {
    nombre: "Cédula del vehículo",
    detalle: "La cédula de identificación del vehículo, con la patente, la marca, el modelo y el año.",
  },
  seguro: {
    nombre: "Seguro del vehículo",
    detalle: "Responsabilidad civil vigente, con cobertura para uso comercial o transporte de mercadería.",
  },
  vtv: {
    nombre: "VTV o RTO",
    detalle: "La verificación técnica vigente. Un vehículo de hasta 3 años puede no necesitarla todavía.",
  },
  antecedentes: {
    nombre: "Certificado de antecedentes penales",
    detalle: "Del Registro Nacional de Reincidencia, con menos de 90 días de emitido. Se renueva cada año.",
  },
  arca: {
    nombre: "Constancia de ARCA",
    detalle: "Tu inscripción como monotributista o responsable inscripto, para facturar lo que cobrás.",
  },
};

export const CATEGORIAS_LICENCIA = ["A", "B1", "B2", "C1", "C2", "C3", "D1", "D2", "D3", "E1", "E2"] as const;
export type CategoriaLicencia = (typeof CATEGORIAS_LICENCIA)[number];

const HABILITA: Record<string, readonly CategoriaLicencia[]> = {
  moto: ["A"],
  utilitario: ["B1", "B2", "C1", "C2", "C3", "D1", "D2", "D3", "E1", "E2"],
  furgon: ["B1", "B2", "C1", "C2", "C3", "D1", "D2", "D3", "E1", "E2"],
  camion: ["C1", "C2", "C3", "E1", "E2"],
};

export const CONDICIONES_ARCA = [
  { id: "monotributo", nombre: "Monotributo" },
  { id: "responsable_inscripto", nombre: "Responsable inscripto" },
] as const;

export const DIAS_ANTECEDENTES = 90;
export const ANIOS_SIN_VTV = 3;

/** Lo que el chofer completa de cada documento, tal como lo escribe. */
export type BorradorDocumento = {
  categoria?: CategoriaLicencia | "";
  vence?: string;
  emitido?: string;
  patente?: string;
  marcaModelo?: string;
  anio?: string;
  aseguradora?: string;
  poliza?: string;
  usoComercial?: boolean;
  exenta?: boolean;
  cuit?: string;
  condicion?: "monotributo" | "responsable_inscripto" | "";
  fotoBase64?: string | null;
};

export function categoriasPara(vehiculoId: string | null | undefined): CategoriaLicencia[] {
  return vehiculoId && HABILITA[vehiculoId] ? [...HABILITA[vehiculoId]] : [...CATEGORIAS_LICENCIA];
}

export function categoriaHabilita(vehiculoId: string | null | undefined, categoria: string): boolean {
  return !vehiculoId || !HABILITA[vehiculoId] || HABILITA[vehiculoId].includes(categoria as CategoriaLicencia);
}

const PATENTES = [/^[A-Z]{3}\d{3}$/, /^[A-Z]{2}\d{3}[A-Z]{2}$/, /^\d{3}[A-Z]{3}$/, /^[A-Z]\d{3}[A-Z]{3}$/];

export function normalizarPatente(texto: string): string {
  return String(texto ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);
}

export function patenteValida(texto: string): boolean {
  const p = normalizarPatente(texto);
  return PATENTES.some((re) => re.test(p));
}

/** "DD/MM/AAAA" mientras se escribe. */
export function formatearFecha(texto: string): string {
  const d = soloDigitos(texto).slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

/** "DD/MM/AAAA" → "AAAA-MM-DD", o null si la fecha no existe. */
export function fechaIso(texto: string | undefined): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(texto ?? "").trim());
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso ? iso : null;
}

/** "AAAA-MM-DD" → "DD/MM/AAAA". */
export function fechaLegible(iso: string | null | undefined): string {
  if (!iso) return "";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

export function hoyArgentina(ahora = new Date()): string {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(ahora);
  const v = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${v("year")}-${v("month")}-${v("day")}`;
}

export function diasEntre(desde: string, hasta: string): number {
  return Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86_400_000);
}

export function puedeEximirVtv(anio: number | null | undefined, hoy = hoyArgentina()): boolean {
  return Number.isInteger(anio) && (anio as number) >= Number(hoy.slice(0, 4)) - ANIOS_SIN_VTV;
}

type Contexto = { vehiculoId?: string | null; anioVehiculo?: number | null; hoy?: string };

function errorDeVencimiento(texto: string | undefined, hoy: string, nombre: string): string | null {
  const iso = fechaIso(texto);
  if (!iso) return `Ingresá el vencimiento ${nombre} (DD/MM/AAAA).`;
  if (iso <= hoy) return "Está vencido: cargá uno vigente.";
  return null;
}

function errorDeLicencia(b: BorradorDocumento, vehiculoId: string | null | undefined, hoy: string): string | null {
  if (!b.categoria) return "Elegí la categoría de tu licencia.";
  if (!categoriaHabilita(vehiculoId, b.categoria)) {
    return vehiculoId === "moto"
      ? "Para la moto necesitás una licencia de clase A."
      : `La categoría ${b.categoria} no habilita tu vehículo. Necesitás ${categoriasPara(vehiculoId).slice(0, 3).join(", ")} o superior.`;
  }
  return errorDeVencimiento(b.vence, hoy, "de la licencia");
}

function errorDeCedula(b: BorradorDocumento, hoy: string): string | null {
  if (!patenteValida(b.patente ?? "")) return "Ingresá una patente válida, por ejemplo AB123CD o ABC123.";
  if ((b.marcaModelo ?? "").trim().length < 2) return "Ingresá la marca y el modelo.";
  const anio = Number(b.anio);
  if (!Number.isInteger(anio) || anio < 1980 || anio > Number(hoy.slice(0, 4)) + 1) return "Ingresá el año del vehículo.";
  return null;
}

function errorDeSeguro(b: BorradorDocumento, hoy: string): string | null {
  if ((b.aseguradora ?? "").trim().length < 2) return "Ingresá la aseguradora.";
  if ((b.poliza ?? "").trim().length < 3) return "Ingresá el número de póliza.";
  if (!b.usoComercial) return "Confirmá que el seguro cubre el uso comercial o el transporte de mercadería.";
  return errorDeVencimiento(b.vence, hoy, "del seguro");
}

function errorDeVtv(b: BorradorDocumento, anio: number | null | undefined, hoy: string): string | null {
  if (b.exenta) {
    return puedeEximirVtv(anio, hoy) ? null : "Tu vehículo ya tiene que tener la VTV o RTO: cargá el vencimiento.";
  }
  return errorDeVencimiento(b.vence, hoy, "de la VTV o RTO");
}

function errorDeAntecedentes(b: BorradorDocumento, hoy: string): string | null {
  const iso = fechaIso(b.emitido);
  if (!iso) return "Ingresá la fecha de emisión (DD/MM/AAAA).";
  if (iso > hoy) return "La fecha de emisión no puede ser futura.";
  if (diasEntre(iso, hoy) > DIAS_ANTECEDENTES) return `El certificado tiene que tener menos de ${DIAS_ANTECEDENTES} días.`;
  return null;
}

function errorDeArca(b: BorradorDocumento): string | null {
  if (!cuitValido(b.cuit ?? "")) return "El CUIT no es válido. Revisá los 11 números.";
  if (!b.condicion) return "Elegí tu condición en ARCA.";
  return null;
}

/** El primer problema del documento, o null si se puede enviar. */
export function errorDelDocumento(tipo: TipoDocumento, b: BorradorDocumento, ctx: Contexto = {}): string | null {
  const hoy = ctx.hoy ?? hoyArgentina();
  const reglas: Record<TipoDocumento, () => string | null> = {
    licencia: () => errorDeLicencia(b, ctx.vehiculoId, hoy),
    cedula: () => errorDeCedula(b, hoy),
    seguro: () => errorDeSeguro(b, hoy),
    vtv: () => errorDeVtv(b, ctx.anioVehiculo, hoy),
    antecedentes: () => errorDeAntecedentes(b, hoy),
    arca: () => errorDeArca(b),
  };
  const problema = reglas[tipo]();
  if (problema) return problema;
  const sinFoto = tipo === "vtv" && b.exenta;
  if (!sinFoto && !b.fotoBase64) return "Subí una foto del documento.";
  return null;
}

/** Lo que espera la API para cada documento. */
export function cuerpoDelDocumento(tipo: TipoDocumento, b: BorradorDocumento): Record<string, unknown> {
  const foto = b.fotoBase64 ?? undefined;
  switch (tipo) {
    case "licencia":
      return { categoria: b.categoria, venceEn: fechaIso(b.vence), fotoBase64: foto };
    case "cedula":
      return { patente: normalizarPatente(b.patente ?? ""), marcaModelo: (b.marcaModelo ?? "").trim(), anio: Number(b.anio), fotoBase64: foto };
    case "seguro":
      return {
        aseguradora: (b.aseguradora ?? "").trim(), poliza: (b.poliza ?? "").trim(),
        venceEn: fechaIso(b.vence), usoComercial: Boolean(b.usoComercial), fotoBase64: foto,
      };
    case "vtv":
      return b.exenta ? { exenta: true } : { venceEn: fechaIso(b.vence), fotoBase64: foto };
    case "antecedentes":
      return { emitidoEn: fechaIso(b.emitido), fotoBase64: foto };
    case "arca":
      return { cuit: soloDigitos(b.cuit ?? ""), condicion: b.condicion, fotoBase64: foto };
  }
}
