import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTema } from "../../hooks/useTema";
import { DISENO as D } from "../../theme/diseno";

/**
 * Marco de las páginas legales: se abren sin sesión desde la portada y
 * también desde el registro. Sin íconos de fuente, porque desde la portada
 * pueden abrirse antes de que carguen las fuentes.
 */
export default function PaginaLegal({
  titulo,
  bajada,
  alVolver,
  children,
}: {
  titulo: string;
  bajada?: string;
  alVolver: () => void;
  children: React.ReactNode;
}) {
  const tema = useTema();
  const insets = useSafeAreaInsets();
  return (
    <View style={tema.estilo([s.raiz, { paddingTop: insets.top }])}>
      <View style={tema.estilo(s.barra)}>
        <Pressable
          onPress={alVolver}
          accessibilityRole="button"
          accessibilityLabel="Volver"
          hitSlop={10}
          style={({ pressed }) => tema.estilo([s.volver, pressed && { opacity: 0.6 }])}
        >
          <Text style={tema.estilo(s.volverTexto)}>← Volver</Text>
        </Pressable>
        <Text style={tema.estilo(s.marca)}>
          logitrak<Text style={tema.estilo(s.punto)}>.</Text>
        </Text>
      </View>
      <ScrollView
        style={s.scroll}
        contentContainerStyle={[s.contenido, { paddingBottom: 40 + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.columna}>
          <Text accessibilityRole="header" style={tema.estilo(s.titulo)}>
            {titulo}
          </Text>
          {bajada ? <Text style={tema.estilo(s.bajada)}>{bajada}</Text> : null}
          {children}
        </View>
      </ScrollView>
    </View>
  );
}

export function TituloSeccion({ children }: { children: React.ReactNode }) {
  const tema = useTema();
  return (
    <Text accessibilityRole="header" style={tema.estilo(s.seccion)}>
      {children}
    </Text>
  );
}

export function Parrafo({ children }: { children: React.ReactNode }) {
  const tema = useTema();
  return <Text style={tema.estilo(s.parrafo)}>{children}</Text>;
}

const s = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: D.fondo },
  barra: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    minHeight: 56,
    borderBottomWidth: 1,
    borderBottomColor: D.borde,
    backgroundColor: D.profundo,
  },
  volver: { minHeight: 44, justifyContent: "center", paddingRight: 12 },
  volverTexto: { color: D.amarillo, fontFamily: D.medio, fontSize: 16 },
  marca: { color: D.texto, fontFamily: D.negrita, fontSize: 20 },
  punto: { color: D.amarillo },
  scroll: { flex: 1 },
  contenido: { paddingHorizontal: 16, paddingTop: 24 },
  columna: { width: "100%", maxWidth: 760, alignSelf: "center" },
  titulo: { color: D.texto, fontFamily: D.titulo, fontSize: 28, lineHeight: 36, marginBottom: 8 },
  bajada: { color: D.secundario, fontFamily: D.cuerpo, fontSize: 16, lineHeight: 24, marginBottom: 20 },
  seccion: { color: D.texto, fontFamily: D.titulo, fontSize: 18, lineHeight: 26, marginTop: 20, marginBottom: 6 },
  parrafo: { color: D.secundario, fontFamily: D.cuerpo, fontSize: 15, lineHeight: 24, marginBottom: 10 },
});
