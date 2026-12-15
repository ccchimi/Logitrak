import { RADIOS } from "../theme/diseno";
import React from "react";
import {
  KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMovimientoReducido } from "../hooks/useMovimientoReducido";
import { useTema } from "../hooks/useTema";

type Props = React.PropsWithChildren<{
  visible: boolean;
  titulo: string;
  alCerrar: () => void;
  ocupado?: boolean;
  ancho?: number;
}>;

export default function Dialogo({ visible, titulo, alCerrar, ocupado, ancho = 440, children }: Props) {
  const { colores } = useTema();
  const reducido = useMovimientoReducido();
  const { width, height, fontScale } = useWindowDimensions();
  const compacto = width < 390 * fontScale || height < 500;

  return (
    <Modal transparent visible={visible} accessibilityLabel={titulo}
      supportedOrientations={["portrait", "portrait-upside-down", "landscape-left", "landscape-right"]}
      animationType={reducido ? "none" : "fade"}
      onRequestClose={() => { if (!ocupado) alCerrar(); }}>
      <SafeAreaView style={s.fondo}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={[s.centro, { margin: compacto ? 12 : 20 }]}>
          <ScrollView
            accessibilityViewIsModal
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
            style={[s.tarjeta, { maxWidth: ancho, backgroundColor: colores.superficie, borderColor: colores.borde }]}
            contentContainerStyle={{ padding: compacto ? 16 : 24, gap: 16 }}
          >
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const s = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: "rgba(0,0,0,0.68)" },
  centro: { flex: 1, alignItems: "center", justifyContent: "center" },
  tarjeta: {
    width: "100%", maxHeight: "100%", flexGrow: 0, flexShrink: 1,
    borderRadius: RADIOS.modal, borderWidth: 1, overflow: "hidden",
  },
});
