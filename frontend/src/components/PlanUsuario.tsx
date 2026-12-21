import React, { useEffect, useRef, useState } from "react";
import { Animated, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Plan } from "../constants/contenidoInicio";
import { useMovimientoReducido } from "../hooks/useMovimientoReducido";
import { useTema } from "../hooks/useTema";
import type { RolUsuario } from "../services/authService";
import { DISENO as D } from "../theme/diseno";
import type { RefView } from "../types/refs";
import Icono from "./Icono";
import { ComparadorPlanes } from "./inicio/SeccionPlanes";

type Nombre = Plan["name"];
type Estado = "sinSuscripciones" | "cargando" | "error" | Nombre;

export function planActual(rol: RolUsuario | undefined, estado: Estado = "sinSuscripciones"): Nombre | null {
  if (rol !== "cliente" || estado === "cargando" || estado === "error") return null;
  return estado === "sinSuscripciones" ? "Free" : estado;
}

export function espacioParaPlan(ancho: number, alto: number, escala: number) {
  return ancho >= 900 * Math.max(1, escala) && alto >= 500;
}

function coloresPlan(plan: Nombre, tema: ReturnType<typeof useTema>) {
  const { colores } = tema;
  switch (plan) {
    case "Free": return [colores.campo, tema.claro ? "#919791" : "#888888", colores.texto];
    case "Plus": return [D.amarillo, D.amarillo, D.profundo];
    case "Pyme": return [D.profundo, D.amarillo, D.amarillo];
    case "A medida": return [colores.superficie, colores.acento, colores.texto];
  }
}

export function PlanUsuario({ plan, perfil = false }: { plan: Nombre; perfil?: boolean }) {
  const tema = useTema();
  const origen = useRef<RefView>(null);
  const [abierto, abrir] = useState(false);
  const [backgroundColor, borderColor, color] = coloresPlan(plan, tema);
  function cerrar() {
    abrir(false);
    requestAnimationFrame(() => origen.current?.focus?.());
  }
  return (
    <>
      <Pressable
        ref={origen}
        accessibilityRole="button"
        accessibilityLabel={`Plan ${plan}, ver planes`}
        onPress={() => abrir(true)}
        style={({ pressed }) => [
          s.acceso,
          perfil && { alignSelf: "flex-start", maxWidth: "100%", flexWrap: "wrap", columnGap: 8, justifyContent: "flex-start" },
          pressed && { opacity: 0.8 },
        ]}
      >
        <View style={[s.etiqueta, { backgroundColor, borderColor }, plan === "A medida" && { borderLeftWidth: 4 }]}>
          <Text style={{ color, fontFamily: D.negrita, fontSize: 12, letterSpacing: 0.6 }}>
            {perfil ? "PLAN " : ""}{plan.toUpperCase()}
          </Text>
        </View>
        {perfil && (
          <View style={s.enlace}>
            <Text style={{ fontFamily: D.titulo, color: tema.colores.texto, fontSize: 13, flexShrink: 1 }}>Ver planes</Text>
            <Icono nombre="chevron" size={18} color={tema.colores.acento} />
          </View>
        )}
      </Pressable>
      {abierto && <ModalPlanes plan={plan} alCerrar={cerrar} />}
    </>
  );
}

function ModalPlanes({ plan, alCerrar }: { plan: Nombre; alCerrar: () => void }) {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const tema = useTema();
  const reducido = useMovimientoReducido();
  const [progreso] = useState(() => new Animated.Value(reducido ? 1 : 0));
  const [foco, enfocar] = useState(false);
  const movil = width < 600 || height < 500;
  const margen = movil ? 0 : 24;
  const padding = movil ? 16 : 24;
  const ancho = Math.min(1228, width - insets.left - insets.right - margen * 2);
  const compacto = height < 550 || fontScale > 1.35;
  useEffect(() => {
    if (reducido) progreso.setValue(1);
    else Animated.timing(progreso, { toValue: 1, duration: 220, useNativeDriver: Platform.OS !== "web" }).start();
    return () => progreso.stopAnimation();
  }, [progreso, reducido]);
  function cerrar() {
    if (reducido) return alCerrar();
    Animated.timing(progreso, { toValue: 0, duration: 160, useNativeDriver: Platform.OS !== "web" })
      .start(({ finished }) => { if (finished) alCerrar(); });
  }
  const titulo = "Elegí el plan que mejor se adapte a vos";
  const indicador = (
    <Text style={{ color: tema.colores.acento, fontFamily: D.titulo, fontSize: 13, flexShrink: 1 }}>
      Plan actual · {plan}
    </Text>
  );
  const encabezado = (
    <View style={{ flexShrink: 1, gap: 4 }}>
      {!compacto && movil && indicador}
      <Text accessibilityRole="header" style={{ color: tema.colores.texto, fontFamily: D.negrita, fontSize: movil ? 20 : 26 }}>{titulo}</Text>
      <Text style={{ color: tema.colores.secundario, fontFamily: D.cuerpo, fontSize: 14 }}>
        Compará los beneficios de cada plan y descubrí nuevas formas de potenciar tus envíos.
      </Text>
    </View>
  );
  return (
    <Modal transparent visible animationType="none" accessibilityLabel={titulo} onRequestClose={cerrar}>
      <Animated.View style={[s.fondo, {
        opacity: progreso, paddingLeft: insets.left, paddingRight: insets.right,
        paddingTop: insets.top + margen, paddingBottom: insets.bottom + margen,
        backgroundColor: movil ? tema.colores.fondo : "rgba(0,0,0,0.6)",
      }]}>
        <Animated.View style={{
          width: ancho, maxHeight: "100%", flexShrink: 1, flexGrow: movil ? 1 : 0,
          backgroundColor: tema.colores.fondo,
          transform: [{ translateY: progreso.interpolate({ inputRange: [0, 1], outputRange: [reducido ? 0 : 12, 0] }) }],
        }}>
          <View style={[s.cabecera, { paddingHorizontal: padding, paddingVertical: compacto ? 4 : 16 }]}>
            {compacto ? indicador : encabezado}
            <Pressable accessibilityRole="button" accessibilityLabel="Cerrar comparador de planes"
              onFocus={() => enfocar(true)} onBlur={() => enfocar(false)} onPress={cerrar}
              style={({ pressed }) => [s.cierre, { borderColor: foco ? tema.colores.acento : tema.colores.borde,
                backgroundColor: pressed ? tema.colores.campo : tema.colores.superficie }]}>
              <Icono nombre="close" color={tema.colores.texto} />
            </Pressable>
          </View>
          <ScrollView style={{ flexShrink: 1, flexGrow: movil ? 1 : 0 }} contentContainerStyle={{ paddingHorizontal: padding, paddingTop: 12, paddingBottom: 24 }}>
            {compacto && <View style={{ marginBottom: 20 }}>{encabezado}</View>}
            <ComparadorPlanes actual={plan} ancho={ancho - padding * 2} escala={fontScale} />
          </ScrollView>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const s = StyleSheet.create({
  acceso: { flexDirection: "row", alignItems: "center", alignContent: "center", justifyContent: "center", minHeight: 44, minWidth: 44, cursor: "pointer" },
  etiqueta: { borderWidth: 1, borderRadius: 0, paddingHorizontal: 8, paddingVertical: 2, maxWidth: "100%" },
  enlace: { flexDirection: "row", alignItems: "center", flexShrink: 1 },
  fondo: { flex: 1, justifyContent: "center", alignItems: "center" },
  cabecera: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12 },
  cierre: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderWidth: 2 },
});
