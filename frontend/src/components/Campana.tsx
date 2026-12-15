import { useTema } from "../hooks/useTema";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { DISENO as D, RADIOS } from "../theme/diseno";
import Icono from "./Icono";
import { avisarCambio, suscribirNoLeidas } from "../services/notificacionesService";

export default function Campana({ onPress, ruta }: { onPress: () => void; ruta: string }) {
  const tema = useTema();
  const [cantidad, setCantidad] = useState(0);

  useEffect(() => suscribirNoLeidas(setCantidad), []);
  useEffect(() => {
    void avisarCambio();
  }, [ruta]);

  const etiqueta = cantidad === 0 ? "Notificaciones" : `Notificaciones, ${cantidad} sin leer`;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      style={({ pressed }) => [s.boton, pressed && { opacity: 0.7 }]}
    >
      <Icono nombre="notifications" size={26} color={tema.color(D.texto)} />
      {cantidad > 0 && (
        <View style={tema.estilo(s.globo)}>
          <Text style={tema.estilo(s.numero)}>{cantidad > 9 ? "9+" : cantidad}</Text>
        </View>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  boton: { width: 48, height: 48, borderRadius: RADIOS.boton, alignItems: "center", justifyContent: "center" },
  globo: {
    position: "absolute",
    top: 4,
    right: 2,
    minWidth: 20,
    minHeight: 20,
    borderRadius: RADIOS.flotante,
    paddingHorizontal: 5,
    backgroundColor: D.amarillo,
    alignItems: "center",
    justifyContent: "center",
  },
  numero: { fontFamily: D.negrita, fontSize: 11, color: "#1D2321" },
});
