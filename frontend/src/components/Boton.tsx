import { useTema } from "../hooks/useTema";
import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import { DISENO as D, RADIOS } from "../theme/diseno";
import Icono, { NombreIcono } from "./Icono";
export default function Boton({
  texto,
  onPress,
  secundario,
  peligro,
  ocupado,
  disabled,
  icono,
}: {
  texto: string;
  onPress: () => void;
  secundario?: boolean;
  peligro?: boolean;
  ocupado?: boolean;
  disabled?: boolean;
  icono?: NombreIcono;
}) {
  const tema = useTema();
  const [hover, setHover] = useState(false);
  const [foco, setFoco] = useState(false);
  const habilitado = !disabled && !ocupado;
  const fondoPeligro = hover && habilitado ? "#921B28" : "#B42332";
  const focoPrimario = peligro ? D.texto : D.fondo;
  const colorCarga = secundario ? D.amarillo : D.fondo;
  const colorIcono = secundario ? "#FFF" : D.fondo;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={texto}
      onFocus={() => setFoco(true)}
      onBlur={() => setFoco(false)}
      aria-busy={!!ocupado}
      aria-disabled={!!disabled || !!ocupado}
      accessibilityState={{
        disabled: !!disabled || !!ocupado,
        busy: !!ocupado,
      }}
      disabled={disabled || ocupado}
      onPress={onPress}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      style={({ pressed }) => [
        tema.estilo([
          s.base,
          secundario && s.secondary,
          (disabled || ocupado) && s.disabled,
        ]),
        habilitado && hover && !peligro && {
          backgroundColor: secundario ? tema.colores.campo : "#FFE744",
        },
        peligro && {
          backgroundColor: pressed ? "#7F1D1D" : fondoPeligro,
          borderColor: "#B42332",
        },
        habilitado && foco && { borderColor: secundario ? tema.colores.acento : focoPrimario },
        pressed && !peligro && { opacity: 0.8 },
      ]}
    >
      {ocupado ? (
        <ActivityIndicator color={peligro ? "white" : tema.color(colorCarga)} />
      ) : (
        icono && (
          <Icono
            nombre={icono}
            size={20}
            color={peligro ? "white" : tema.color(colorIcono)}
          />
        )
      )}
      <Text
        style={[
          tema.estilo([s.text, secundario && { color: "#FFF" }]),
          peligro && {
            color: "white",
            fontFamily: D.negrita,
            fontWeight: "700",
          },
        ]}
      >
        {texto}
      </Text>
    </Pressable>
  );
}
const s = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: RADIOS.boton,
    backgroundColor: D.amarillo,
    borderWidth: 1,
    borderColor: D.amarillo,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  secondary: { backgroundColor: "transparent", borderColor: "#787878" },
  disabled: { opacity: 0.55 },
  text: {
    fontFamily: D.titulo,
    fontSize: 14,
    color: D.fondo,
    flexShrink: 1,
    textAlign: "center",
  },
});
