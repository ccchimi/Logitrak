import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTema } from "../../hooks/useTema";
import { DISENO as D, RADIOS } from "../../theme/diseno";
import Icono from "../Icono";

const pasos = [
  ["card", "Dorso del DNI", "Enfocá el código de barras grande sin taparlo."],
  ["camara", "Frente del DNI", "Incluí las cuatro esquinas y evitá los reflejos."],
  ["person", "Selfie", "Centrate en el marco y seguí las indicaciones."],
] as const;

export function GuiaIdentidad() {
  const { estilo, colores } = useTema();
  return (
    <View style={s.lista}>
      {pasos.map(([icono, titulo, ayuda], i) => (
        <View key={titulo} style={s.fila}>
          <View style={estilo(s.icono)}>
            <Icono nombre={icono} size={22} color={colores.acento} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={estilo(s.etiqueta)}>{i + 1}. {titulo}</Text>
            <Text style={estilo(s.ayuda)}>{ayuda}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

export function ProgresoIdentidad({ paso }: { paso: number }) {
  const { estilo, colores } = useTema();
  return (
    <View style={s.lista}>
      <Text accessibilityLiveRegion="polite" style={estilo(s.etiqueta)}>
        Paso {paso} de {pasos.length} · {pasos[paso - 1][1]}
      </Text>
      <View accessible accessibilityRole="progressbar" accessibilityLabel="Capturas de identidad"
        accessibilityValue={{ min: 1, max: pasos.length, now: paso }} style={s.fila}>
        {pasos.map(([, titulo], i) => (
          <View key={titulo} style={[s.tramo, { backgroundColor: i < paso ? colores.acento : colores.borde }]} />
        ))}
      </View>
    </View>
  );
}

export function Vencimiento({ fecha }: { fecha?: string }) {
  const { estilo } = useTema();
  if (!fecha || !Number.isFinite(Date.parse(fecha))) return null;
  const hora = new Date(fecha).toLocaleTimeString("es-AR", {
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  });
  return <Text style={estilo(s.ayuda)}>El código vence a las {hora} (hora local).</Text>;
}

const s = StyleSheet.create({
  lista: { gap: 12 },
  fila: { flexDirection: "row", gap: 10, alignItems: "center" },
  icono: {
    width: 40, height: 40, borderRadius: RADIOS.contenedor, backgroundColor: D.fondo,
    alignItems: "center", justifyContent: "center",
  },
  etiqueta: { fontFamily: D.titulo, fontSize: 15, color: D.texto },
  ayuda: { fontFamily: "DMSans_400Regular", fontSize: 15, lineHeight: 21, color: D.secundario },
  tramo: { flex: 1, height: 5, borderRadius: RADIOS.progreso },
});
