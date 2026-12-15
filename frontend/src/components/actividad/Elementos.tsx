import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useTema } from "../../hooks/useTema";
import { DISENO as D, RADIOS } from "../../theme/diseno";
import Icono, { type NombreIcono } from "../Icono";

type Props = {
  texto: string;
  accion: () => void;
  etiqueta?: string;
  principal?: boolean;
  seleccionado?: boolean;
  disabled?: boolean;
  expandido?: boolean;
};

export function Accion({ texto, accion, etiqueta, principal, seleccionado, disabled, expandido }: Props) {
  const { colores } = useTema();
  const [foco, setFoco] = useState(false);
  const [hover, setHover] = useState(false);
  const fuerte = principal || seleccionado;
  const fondo = hover ? colores.campo : colores.superficie;
  const borde = fuerte ? D.amarillo : colores.borde;
  const resalte = hover ? colores.acento : borde;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta ?? texto}
      accessibilityState={{ selected: seleccionado, disabled, expanded: expandido }}
      onPress={accion}
      disabled={disabled}
      onFocus={() => setFoco(true)}
      onBlur={() => setFoco(false)}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      style={({ pressed }) => [s.boton, {
        backgroundColor: fuerte ? D.amarillo : fondo,
        borderColor: foco ? colores.texto : resalte,
        opacity: pressed ? 0.75 : 1,
      }, disabled && { opacity: 0.55 }]}
    >
      <Text style={[s.etiqueta, { color: fuerte ? D.fondo : colores.texto }]}>{texto}</Text>
    </Pressable>
  );
}

export function Estado({ titulo, detalle, icono, accion, cargando }: {
  titulo: string;
  detalle?: string;
  icono?: NombreIcono;
  accion?: Props;
  cargando?: boolean;
}) {
  const tema = useTema();
  return (
    <View style={tema.estilo(s.estado)}>
      {cargando ? <ActivityIndicator color={tema.colores.acento} /> :
        <Icono nombre={icono ?? "help"} size={36} color={tema.colores.acento} />}
      <Text accessibilityLiveRegion="polite" style={tema.estilo(s.titulo)}>{titulo}</Text>
      {detalle && <Text style={tema.estilo(s.detalle)}>{detalle}</Text>}
      {accion && <Accion {...accion} principal />}
    </View>
  );
}

export const s = StyleSheet.create({
  contenido: { width: "100%", maxWidth: 1080, alignSelf: "center", padding: 16, paddingBottom: 88, gap: 16 },
  fila: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  tarjeta: { padding: 16, gap: 10, borderRadius: RADIOS.tarjeta, backgroundColor: D.superficie, borderWidth: 1, borderColor: D.borde,
    shadowColor: "#000", shadowRadius: 8, shadowOpacity: 0.09, shadowOffset: { width: 0, height: 3 } },
  titulo: { fontFamily: D.titulo, color: D.texto, fontSize: 16, flexShrink: 1 },
  cuerpo: { fontFamily: D.cuerpo, color: D.secundario, fontSize: 14, lineHeight: 21, flexShrink: 1 },
  detalle: { fontFamily: D.cuerpo, color: D.secundario, textAlign: "center", maxWidth: 400, fontSize: 14, lineHeight: 21 },
  estado: { alignItems: "center", gap: 12, padding: 24, backgroundColor: D.superficie, borderRadius: RADIOS.tarjeta },
  boton: { minHeight: 44, maxWidth: "100%", justifyContent: "center", paddingHorizontal: 13, paddingVertical: 7, borderRadius: RADIOS.boton, borderWidth: 2 },
  etiqueta: { fontFamily: D.titulo, fontSize: 13, textAlign: "center" },
});
