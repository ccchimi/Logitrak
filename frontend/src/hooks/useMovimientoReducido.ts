import { useSyncExternalStore } from "react";
import { AccessibilityInfo, Platform } from "react-native";

const oyentes = new Set<() => void>();
let desconectar: (() => void) | undefined;
let reducido = true;

function actualizar(valor: boolean) {
  if (reducido === valor) return;
  reducido = valor;
  oyentes.forEach((avisar) => avisar());
}

function conectar() {
  if (Platform.OS === "web") {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const consulta = window.matchMedia("(prefers-reduced-motion: reduce)");
    const leer = () => actualizar(consulta.matches);
    leer();
    if (consulta.addEventListener) {
      consulta.addEventListener("change", leer);
      return () => consulta.removeEventListener("change", leer);
    }
    consulta.addListener(leer);
    return () => consulta.removeListener(leer);
  }

  // Una lectura inicial tardía no debe pisar un cambio del sistema.
  let vigente = true;
  const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", (valor) => {
    vigente = false;
    actualizar(valor);
  });
  void AccessibilityInfo.isReduceMotionEnabled().then((valor) => {
    if (vigente) actualizar(valor);
  }).catch(() => { /* Ante la duda conservamos el movimiento reducido. */ });
  return () => {
    vigente = false;
    sub.remove();
  };
}

function suscribir(avisar: () => void) {
  oyentes.add(avisar);
  if (oyentes.size === 1) desconectar = conectar();
  return () => {
    oyentes.delete(avisar);
    if (!oyentes.size) {
      desconectar?.();
      desconectar = undefined;
      reducido = true;
    }
  };
}

const leer = () => reducido;
export function useMovimientoReducido() {
  return useSyncExternalStore(suscribir, leer, () => true);
}
