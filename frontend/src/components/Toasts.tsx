import { DISENO as D, RADIOS } from "../theme/diseno";
import { useTema } from "../hooks/useTema";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useMovimientoReducido } from "../hooks/useMovimientoReducido";

export type TipoToast = "exito" | "info" | "alerta" | "error";

export interface ToastItem {
  id: number;
  tipo: TipoToast;
  titulo: string;
  detalle?: string;
}

const DURACION_MS = 6500;

let proximoId = 1;

export function useToasts() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  const cerrar = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const mostrar = useCallback(
    (tipo: TipoToast, titulo: string, detalle?: string) => {
      const id = proximoId++;
      const timers = timersRef.current;
      if (timers.size >= 3) {
        const primero = timers.keys().next().value;
        if (primero !== undefined) {
          clearTimeout(timers.get(primero));
          timers.delete(primero);
        }
      }
      setToasts((prev) => [...prev.slice(-2), { id, tipo, titulo, detalle }]);
      timersRef.current.set(
        id,
        setTimeout(() => cerrar(id), DURACION_MS),
      );
      return id;
    },
    [cerrar],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  return { toasts, mostrar, cerrar };
}

const ICONOS: Record<TipoToast, string> = {
  exito: "✓",
  info: "ℹ",
  alerta: "⚠",
  error: "✕",
};

const ACENTOS: Record<TipoToast, string> = {
  exito: "#10B981",
  info: D.amarillo,
  alerta: "#F59E0B",
  error: "#EF4444",
};

function ToastCard({
  toast,
  onCerrar,
}: {
  toast: ToastItem;
  onCerrar: (id: number) => void;
}) {
  const tema = useTema();
  const reducido = useMovimientoReducido();
  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reducido) {
      anim.setValue(1);
      return;
    }
    const entrada = Animated.timing(anim, {
      toValue: 1,
      duration: 190,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    entrada.start();
    return () => entrada.stop();
  }, [anim, reducido]);

  const acento = ACENTOS[toast.tipo];
  const colorIcono = {
    error: tema.colores.error,
    exito: tema.colores.exito,
    info: tema.colores.acento,
    alerta: tema.colores.acento,
  }[toast.tipo];

  return (
    <Animated.View
      accessibilityLiveRegion={toast.tipo === "error" ? "assertive" : "polite"}
      style={tema.estilo([
        estilos.card,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [-8, 0],
              }),
            },
          ],
        },
      ])}
    >
      <View aria-hidden
        style={tema.estilo([
          estilos.icono,
          { backgroundColor: `${acento}22`, borderColor: `${acento}55` },
        ])}
      >
        <Text style={[estilos.iconoTexto, { color: colorIcono }]}>
          {ICONOS[toast.tipo]}
        </Text>
      </View>

      <View style={tema.estilo(estilos.textos)}>
        <Text style={tema.estilo(estilos.titulo)}>{toast.titulo}</Text>
        {toast.detalle ? (
          <Text style={tema.estilo(estilos.detalle)}>{toast.detalle}</Text>
        ) : null}
      </View>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Cerrar notificación"
        style={tema.estilo({
          minWidth: 44,
          minHeight: 44,
          alignItems: "center",
          justifyContent: "center",
        })}
        onPress={() => onCerrar(toast.id)}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Text style={tema.estilo(estilos.cerrar)}>✕</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export function ToastStack({
  toasts,
  onCerrar,
  topOffset = 16,
}: {
  toasts: ToastItem[];
  onCerrar: (id: number) => void;
  topOffset?: number;
}) {
  const tema = useTema();
  if (toasts.length === 0) return null;

  return (
    <View pointerEvents="box-none" style={tema.estilo([estilos.stack, { top: topOffset }])}>
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onCerrar={onCerrar} />
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  stack: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 1000,
    alignItems: "center",
    gap: 8,
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    width: "100%",
    maxWidth: 440,
    backgroundColor: D.superficie,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.14)",
    borderRadius: RADIOS.flotante,
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 10,
  },

  icono: {
    minWidth: 32,
    minHeight: 32,
    borderRadius: RADIOS.contenedor,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  iconoTexto: {
    fontSize: 15,
    fontWeight: "900",
  },

  textos: { flex: 1 },

  titulo: {
    color: "#FFFFFF",
    fontSize: 13,
    fontFamily: "DMSans_700Bold",
  },

  detalle: {
    color: D.secundario,
    fontSize: 13,
    lineHeight: 20,
    fontFamily: "DMSans_400Regular",
    marginTop: 1,
  },

  cerrar: {
    color: D.texto,
    fontSize: 13,
    fontWeight: "900",
    paddingHorizontal: 2,
  },
});
