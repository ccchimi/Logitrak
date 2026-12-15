import { estadisticasChofer } from "../estadisticasChofer";
import type { AsignacionRegistro } from "../../services/asignacionesService";

const hoy = new Date(2026, 11, 14, 12);
function registro(dias: number, cambios: Partial<AsignacionRegistro> = {}) {
  const fecha = new Date(2026, 11, 14 - dias).toISOString();
  return { estado: "completada", generadaEn: fecha, respondidaEn: fecha, pagoChofer: 750, ...cambios } as AsignacionRegistro;
}
const lista = [0, 6, 7, 29, 30, 364, 365, -1].map(d => registro(d));

test.each([7, 30, 365] as const)("limita totales y barras a %i días locales", dias => {
  const d = estadisticasChofer(lista, dias, hoy);
  expect(d.entregas).toBe({ 7: 2, 30: 4, 365: 6 }[dias]);
  expect(d.ganancias).toBe(d.entregas * 750);
  expect(d.barras).toHaveLength({ 7: 7, 30: 6, 365: 13 }[dias]);
  expect(d.barras.reduce((n, b) => n + b.entregas, 0)).toBe(d.entregas);
  expect(d.barras[0].entregas).toBeGreaterThan(0);
});

test("distingue el cierre del alta y separa pendientes de vencidas", () => {
  const d = estadisticasChofer([
    registro(8, { respondidaEn: hoy.toISOString() }), registro(0),
    registro(1, { estado: "ofrecida" }), registro(2, { estado: "expirada" }),
    registro(3, { estado: "rechazada" }), registro(7, { estado: "rechazada" }),
  ], 7, hoy);
  expect(d).toMatchObject({ total: 4, entregas: 2, cumplimiento: 25,
    estados: { ofrecida: 1, expirada: 1, rechazada: 1, completada: 1 } });
});

test("advierte sobre el tope y evita inventar fechas, importes o porcentajes", () => {
  expect(estadisticasChofer([], 7, hoy).cumplimiento).toBeNull();
  expect(estadisticasChofer(Array(100).fill(registro(0)), 365, hoy).limitado).toBe(true);
  expect(estadisticasChofer([registro(0, { pagoChofer: null }), registro(1, { respondidaEn: null })], 7, hoy))
    .toMatchObject({ sinFecha: 1, entregas: 1, sinPago: 1, ganancias: null });
});
