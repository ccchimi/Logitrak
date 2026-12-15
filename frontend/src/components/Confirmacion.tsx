import { useTema } from "../hooks/useTema";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Boton from "./Boton";
import Dialogo from "./Dialogo";
import { DISENO as D } from "../theme/diseno";
export default function Confirmacion({
  visible,
  titulo,
  detalle,
  ocupado,
  textoConfirmar = "Confirmar operación",
  textoCancelar = "Cancelar",
  onCancelar,
  onConfirmar,
  children,
}: {
  visible: boolean;
  titulo: string;
  detalle: string;
  ocupado?: boolean;
  textoConfirmar?: string;
  textoCancelar?: string;
  onCancelar: () => void;
  onConfirmar: () => void;
  /** Contenido extra entre el detalle y los botones (por ejemplo, un campo). */
  children?: React.ReactNode;
}) {
  const tema = useTema();
  return (
    <Dialogo visible={visible} titulo={titulo} ocupado={ocupado} alCerrar={onCancelar}>
      <Text accessibilityRole="header" style={tema.estilo(s.title)}>
        {titulo}
      </Text>
      <Text style={tema.estilo(s.detail)}>{detalle}</Text>
      {children}
      <View style={tema.estilo({ gap: 12 })}>
        <Boton
          texto={textoCancelar}
          secundario
          disabled={ocupado}
          onPress={onCancelar}
        />
        <Boton
          texto={ocupado ? "Procesando…" : textoConfirmar}
          ocupado={ocupado}
          onPress={onConfirmar}
        />
      </View>
    </Dialogo>
  );
}
const s = StyleSheet.create({
  title: { fontFamily: D.titulo, color: "#FFF", fontSize: 22 },
  detail: {
    fontFamily: D.cuerpo,
    color: "#C6D0C9",
    fontSize: 14,
    lineHeight: 24,
  },
});
