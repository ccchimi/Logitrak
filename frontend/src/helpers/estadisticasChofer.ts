import type { AsignacionRegistro } from "../services/asignacionesService";

export const periodos = [7, 30, 365] as const;
export type Periodo = (typeof periodos)[number];
const meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function fecha(d: Date) {
  return `${d.getDate()} ${meses[d.getMonth()]} ${d.getFullYear()}`;
}

function intervalos(inicio: Date, fin: Date, dias: Periodo) {
  const grupos = [];
  let cursor = new Date(inicio);
  while (cursor <= fin) {
    const siguiente = new Date(cursor);
    if (dias === 365) siguiente.setMonth(cursor.getMonth() + 1, 1);
    else siguiente.setDate(cursor.getDate() + (dias === 30 ? 5 : 1));
    const hasta = new Date(Math.min(+fin, +siguiente - 1));
    grupos.push({
      inicio: +cursor,
      etiqueta: dias === 365 ? meses[cursor.getMonth()] : String(cursor.getDate()),
      rango: dias === 7 ? fecha(cursor) : `${fecha(cursor)} – ${fecha(hasta)}`,
      entregas: 0,
      ganancias: 0,
      sinPago: 0,
    });
    cursor = siguiente;
  }
  return grupos;
}

export function estadisticasChofer(historial: AsignacionRegistro[], dias: Periodo, ahora: Date) {
  const inicio = new Date(ahora);
  inicio.setHours(0, 0, 0, 0);
  inicio.setDate(inicio.getDate() - dias + 1);
  const barras = intervalos(inicio, ahora, dias);
  const enRango = (fecha: number) => fecha >= +inicio && fecha <= +ahora;
  const estados = { ofrecida: 0, aceptada: 0, completada: 0, rechazada: 0, expirada: 0 };
  let sinFecha = 0;
  for (const a of historial) {
    const alta = Date.parse(a.generadaEn ?? "");
    const cierre = Date.parse(a.respondidaEn ?? "");
    if (!Number.isFinite(alta) || (a.estado === "completada" && !Number.isFinite(cierre))) sinFecha++;
    if (enRango(alta)) estados[a.estado]++;
    if (a.estado !== "completada" || !enRango(cierre)) continue;
    const barra = barras.find((_, i) => !barras[i + 1] || cierre < barras[i + 1].inicio)!;
    barra.entregas++;
    if (a.pagoChofer == null || !Number.isFinite(a.pagoChofer)) barra.sinPago++;
    else barra.ganancias += a.pagoChofer;
  }
  const total = Object.values(estados).reduce((a, b) => a + b, 0);
  const entregas = barras.reduce((n, b) => n + b.entregas, 0);
  const sinPago = barras.reduce((n, b) => n + b.sinPago, 0);
  const ganancias = barras.reduce((n, b) => n + b.ganancias, 0);
  return {
    rango: `${fecha(inicio)} – ${fecha(ahora)}`,
    limitado: historial.length >= 100,
    sinFecha, barras, estados, total, entregas, sinPago,
    ganancias: entregas && entregas === sinPago ? null : ganancias,
    cumplimiento: total ? Math.round(100 * estados.completada / total) : null,
  };
}

export type ResumenChofer = ReturnType<typeof estadisticasChofer>;
