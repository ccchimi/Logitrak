import { llamarApi } from "./api";

export const unidades = ["moto", "utilitario", "furgon", "camion"] as const;
export type Unidad = typeof unidades[number];
export type Tarifario = {
  version: number;
  porcentajeChofer: number;
  minimos: Record<Unidad, number>;
};
export type Registro = Tarifario & { autor: number | null; motivo: string; creadoEn: string };
export const obtenerTarifas = () =>
  llamarApi<{ exito: true; actual: Tarifario; historial: Registro[] }>("/api/tarifas", { conAuth: true });
export const publicarTarifas = (cuerpo: Tarifario & { motivo: string }) =>
  llamarApi<{ exito: true; actual: Registro }>("/api/tarifas", { conAuth: true, metodo: "POST", cuerpo });
