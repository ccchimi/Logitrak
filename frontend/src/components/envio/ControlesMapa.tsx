import React from "react";
import { Pressable, Text, View } from "react-native";
import { useTema } from "../../hooks/useTema";
import { DISENO as D } from "../../theme/diseno";
import Icono from "../Icono";

export default function ControlesMapa({ ruta, chofer }: { ruta: () => void; chofer?: () => void }) {
  const tema = useTema();
  const accion = (texto: string, onPress: () => void, icono: "pin" | "truck") => (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => ({
        flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
        minHeight: 46, padding: 6, gap: 6, opacity: pressed ? 0.65 : 1,
      })}>
      <Icono nombre={icono} size={18} color={D.amarillo} />
      <Text style={tema.estilo({ color: D.texto, fontFamily: D.medio, fontSize: 13, flexShrink: 1 })}>{texto}</Text>
    </Pressable>
  );
  return (
    <View style={tema.estilo({ flexDirection: "row", backgroundColor: D.superficie })}>
      {accion("Centrar ruta", ruta, "pin")}
      {chofer && accion("Ver chofer", chofer, "truck")}
    </View>
  );
}
