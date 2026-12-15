import React from "react";
import { Text } from "react-native";
import { useTema } from "../../hooks/useTema";
import Boton from "../Boton";
import Dialogo from "./Dialogo";
import { s } from "./estilos";

export interface Aviso {
  titulo: string;
  detalle: string;
}

export default function AvisoModal({ aviso, onCerrar }: { aviso: Aviso | null; onCerrar: () => void }) {
  const tema = useTema();
  if (!aviso) return null;
  return (
    <Dialogo titulo={aviso.titulo} icono="notifications" onCerrar={onCerrar}>
      <Text style={tema.estilo(s.description)}>{aviso.detalle}</Text>
      <Boton texto="Cerrar" secundario onPress={onCerrar} />
    </Dialogo>
  );
}
