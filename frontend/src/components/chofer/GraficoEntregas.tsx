import React, { useEffect, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useMovimientoReducido } from "../../hooks/useMovimientoReducido";
import { useTema } from "../../hooks/useTema";
import { formatearARS } from "../../helpers/formato";
import type { Periodo, ResumenChofer } from "../../helpers/estadisticasChofer";
import { DISENO as D, RADIOS } from "../../theme/diseno";
import { PanelAdmin, TextoAdmin } from "../admin/ElementosAdmin";

const agrupacion = {
  7: "Por día",
  30: "Por bloques de 5 días · se indica el día inicial",
  365: "Por mes · dentro del rango seleccionado",
};

type Props = { datos: ResumenChofer; dias: Periodo };
type Barra = ResumenChofer["barras"][number];

function detalle(b: Barra) {
  const monto = b.sinPago === b.entregas && b.entregas ? "Importe sin informar" : formatearARS(b.ganancias);
  return `${b.rango} · ${b.entregas} ${b.entregas === 1 ? "entrega" : "entregas"} · ${monto}${b.sinPago && b.sinPago < b.entregas ? " (parcial)" : ""}`;
}

export default function GraficoEntregas({ datos, dias }: Props) {
  const { colores: c } = useTema();
  const reducido = useMovimientoReducido();
  const [avance] = useState(() => new Animated.Value(1));
  const [elegida, elegir] = useState<number | null>(null);
  const [sobre, apuntar] = useState<number | null>(null);
  const [foco, enfocar] = useState<number | null>(null);
  const { barras, entregas } = datos;
  const [ancho, medir] = useState(0);
  const dividir = dias === 365 && ancho < barras.length * 44;
  const maximo = Math.max(1, ...barras.map(b => b.entregas));
  const indice = sobre ?? foco ?? elegida;
  const activa = indice !== null && barras[indice] ? indice : barras.findIndex(b => b.entregas === maximo);
  useEffect(() => {
    if (reducido || !entregas) {
      avance.setValue(1);
      return;
    }
    avance.setValue(0);
    const animacion = Animated.timing(avance, { toValue: 1, duration: 380, useNativeDriver: false });
    animacion.start();
    return () => animacion.stop();
  }, [avance, reducido, entregas, barras]);

  return (
    <PanelAdmin style={s.panel}>
      <TextoAdmin tipo="heading">Entregas completadas</TextoAdmin>
      <TextoAdmin tipo="muted">
        {agrupacion[dias]}
        {" · Según fecha de cierre"}
      </TextoAdmin>
      {!entregas ? (
        <TextoAdmin>{datos.limitado || datos.sinFecha
          ? "Sin entregas verificables en los datos disponibles."
          : "No completaste viajes en este período."}</TextoAdmin>
      ) : (
        <>
          <View style={[s.detalle, { backgroundColor: c.fondo, borderLeftColor: c.acento }]}>
            <Text role={sobre !== null ? "tooltip" : undefined} accessibilityLiveRegion="polite" style={[s.texto, { color: c.texto }]}>
              {detalle(barras[activa])}
            </Text>
          </View>
          <View style={s.grafico} onLayout={e => medir(e.nativeEvent.layout.width)}>
            {barras.map((b, i) => {
              const actual = i === activa;
              const color = actual ? c.acento : c.secundario;
              return (
                <Pressable
                  key={b.inicio}
                  accessibilityRole="button"
                  accessibilityLabel={detalle(b)}
                  accessibilityState={{ selected: elegida === i }}
                  onHoverIn={() => apuntar(i)}
                  onHoverOut={() => apuntar(null)}
                  onFocus={() => enfocar(i)}
                  onBlur={() => enfocar(null)}
                  onPress={() => elegir(i)}
                  style={({ pressed }) => [s.columna, {
                    flexBasis: dividir ? "14%" : 0,
                    borderColor: foco === i ? c.acento : "transparent",
                    opacity: pressed ? 0.65 : 1,
                  }]}
                >
                  <Text style={[s.texto, { color }]}>{b.entregas}</Text>
                  <Animated.View style={[s.barra, {
                    backgroundColor: color,
                    height: avance.interpolate({ inputRange: [0, 1], outputRange: [0, 126 * b.entregas / maximo] }),
                  }]} />
                  <Text style={[s.eje, { color, borderTopColor: c.borde }]}>
                    {b.etiqueta}{dias === 365 ? "\n" + String(new Date(b.inicio).getFullYear()).slice(-2) : ""}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <TextoAdmin tipo="muted">Seleccioná una barra para ver las fechas y las ganancias.</TextoAdmin>
        </>
      )}
    </PanelAdmin>
  );
}

const s = StyleSheet.create({
  panel: { flexGrow: 2, flexShrink: 1, flexBasis: 640, padding: 16, gap: 10 },
  detalle: { borderRadius: RADIOS.contenedor, borderLeftWidth: 3, padding: 12 },
  grafico: { flexDirection: "row", flexWrap: "wrap", rowGap: 12 },
  columna: { flexGrow: 1, minWidth: 0, alignItems: "center", justifyContent: "flex-end",
    paddingTop: 8, borderRadius: RADIOS.contenedor, borderWidth: 2, gap: 4, minHeight: 216 },
  barra: { width: "65%", maxWidth: 46, borderRadius: RADIOS.progreso },
  texto: { fontFamily: "DMSans_700Bold", fontSize: 14 },
  eje: { fontFamily: D.medio, fontSize: 12, textAlign: "center", width: "100%", borderTopWidth: 1, paddingTop: 6 },
});
