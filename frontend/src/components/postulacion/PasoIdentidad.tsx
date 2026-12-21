import React from "react";
import { Platform, Text, useWindowDimensions, View } from "react-native";
import { useTema } from "../../hooks/useTema";
import { styles as s } from "../../styles/PostulacionStyles";
import type { ResultadoEscaneo } from "../EscanerIdentidad";
import { GuiaIdentidad } from "./GuiaIdentidad";
import Boton from "../Boton";
import Icono from "../Icono";

type Props = {
  escaneo: ResultadoEscaneo | null;
  error?: string;
  onEscanear: () => void;
  desdeTelefono?: boolean;
  onUsarTelefono?: () => void;
};

export default function PasoIdentidad({ escaneo, desdeTelefono, error, onEscanear, onUsarTelefono }: Props) {
  const { width } = useWindowDimensions();
  const conTelefono = Platform.OS === "web" && !!onUsarTelefono;
  let textoEscanear = "Escanear DNI y tomar selfie";
  if (escaneo) textoEscanear = conTelefono ? "Repetir con esta cámara" : "Volver a verificar";
  else if (conTelefono) textoEscanear = "Usar la cámara de este dispositivo";
  const tema = useTema();
  return (
    <View style={tema.estilo(s.fields)}>
      <View style={tema.estilo([s.identity, width < 600 && { padding: 14 }, !!escaneo && { borderColor: "#78C79B" }])}>
        {escaneo ? (
          <>
            <Icono nombre="check" size={32} color={tema.colores.exito} />
            <Text accessibilityLiveRegion="polite" style={tema.estilo(s.vehicleTitle)}>
              {desdeTelefono ? "Recibimos las capturas del teléfono" : "Capturas listas"}
            </Text>
            <Text style={tema.estilo(s.description)}>
              Continuá para revisar tus datos. La validación final se realiza al enviar la postulación.
            </Text>
          </>
        ) : <GuiaIdentidad />}
        {conTelefono ? (
          <Boton texto={escaneo ? "Repetir con el teléfono" : "Seguir con el teléfono"}
            icono="phone" onPress={onUsarTelefono} />
        ) : null}
        <Boton
          texto={textoEscanear}
          secundario={!!escaneo || conTelefono}
          icono="card"
          onPress={onEscanear}
        />
      </View>
      <Text style={tema.estilo(s.description)}>
        {conTelefono && !escaneo ? "Si estás en la computadora, elegí “Seguir con el teléfono” para ver el QR. " : ""}Si la cámara no lee el código, en el escaneo podés subir una foto del DNI. Si cambiás tu nombre o DNI, tendrás que
        repetir la verificación.
      </Text>
      {!!error && (
        <Text accessibilityRole="alert" style={tema.estilo(s.error)}>
          {error}
        </Text>
      )}
    </View>
  );
}
