import { useTema } from "../hooks/useTema";
import React, { useEffect, useState } from "react";
import { useMovimientoReducido } from "../hooks/useMovimientoReducido";
import { Animated, StyleSheet, Text, View } from "react-native";
import { DISENO as D, RADIOS } from "../theme/diseno";
export default function CargaLista({ etiqueta = "Cargando envíos" }: { etiqueta?: string }) {
  const tema = useTema();
  const reducido = useMovimientoReducido();
  const [opacidad] = useState(() => new Animated.Value(1));
  const relleno = { backgroundColor: tema.claro ? tema.colores.borde : D.campo };
  useEffect(() => {
    opacidad.setValue(1);
    if (reducido) return;
    const pulso = Animated.loop(Animated.sequence([0.6, 1].map(toValue =>
      Animated.timing(opacidad, { toValue, duration: 850, useNativeDriver: true, isInteraction: false }),
    )));
    pulso.start();
    return () => pulso.stop();
  }, [opacidad, reducido]);

  return (
    <View
      accessibilityRole="progressbar"
      aria-label={etiqueta}
      aria-busy
      style={tema.estilo({ gap: 14 })}
    >
      <Text accessibilityLiveRegion="polite" style={tema.estilo(s.text)}>
        {etiqueta}…
      </Text>
      <Animated.View aria-hidden style={{ gap: 14, opacity: opacidad }}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[s.row, { backgroundColor: tema.colores.superficie }]}>
            <View style={[s.icon, relleno]} />
            <View style={s.lines}>
              <View style={[s.line, relleno]} />
              <View style={[s.line, relleno, { width: "40%", height: 10 }]} />
            </View>
          </View>
        ))}
      </Animated.View>
    </View>
  );
}
const s = StyleSheet.create({
  text: { color: D.secundario, fontFamily: D.cuerpo, fontSize: 13 },
  row: {
    flexDirection: "row",
    gap: 16,
    padding: 18,
    borderRadius: RADIOS.tarjeta,
  },
  icon: { width: 36, height: 36, borderRadius: RADIOS.contenedor },
  lines: { flex: 1, justifyContent: "center", gap: 10 },
  line: {
    height: 14,
    width: "80%",
    borderRadius: RADIOS.contenedor,
  },
});
