import { useTema } from "../../hooks/useTema";
import React from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { styles } from "../../styles/SolicitudEnvioStyles";
import Icono from "../Icono";
import { BOT_META } from "../../services/botLogistica";
import {
  ChatStep,
  ConfirmacionPendiente,
} from "../../helpers/pasosSolicitudEnvio";

type Props = {
  pregunta: ChatStep | undefined;
  confirmacion: ConfirmacionPendiente | null;
  texto: string;
  deshabilitado: boolean;
  envioDeshabilitado: boolean;
  onCambiarTexto: (texto: string) => void;
  onEnter: () => void;
  onEnviar: () => void;
  onSaltear: () => void;
  /** Direcciones parecidas a una rechazada (US-01); tocar una la manda como respuesta. */
  sugerencias?: string[];
  onElegirSugerencia?: (direccion: string) => void;
};

export default function ComposerBoxy({
  pregunta,
  confirmacion,
  texto,
  deshabilitado,
  envioDeshabilitado,
  onCambiarTexto,
  onEnter,
  onEnviar,
  onSaltear,
  sugerencias = [],
  onElegirSugerencia = () => undefined,
}: Props) {
  const tema = useTema();
  return (
    <View style={tema.estilo(styles.composerShell)}>
      <View style={tema.estilo(styles.inputMeta)}>
        <Text style={tema.estilo(styles.inputLabel)}>
          {confirmacion
            ? `Confirmá el dato a ${BOT_META.nombre}`
            : pregunta
              ? `Respondé a ${BOT_META.nombre}`
              : "Conversación finalizada"}
        </Text>

        {pregunta?.optional && !confirmacion ? (
          <Text style={tema.estilo(styles.optionalBadge)}>Opcional</Text>
        ) : null}
      </View>

      {sugerencias.length ? (
        <View style={tema.estilo(styles.sugerencias)} accessibilityLabel="Direcciones sugeridas por Boxy">
          {sugerencias.map((s) => (
            <TouchableOpacity
              key={s}
              style={tema.estilo(styles.sugerenciaBoton)}
              accessibilityRole="button"
              accessibilityLabel={`Usar ${s}`}
              disabled={deshabilitado}
              onPress={() => onElegirSugerencia(s)}
            >
              <Text style={tema.estilo(styles.sugerenciaTexto)}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      <View style={tema.estilo(styles.inputRow)}>
        <TextInput
          accessibilityLabel="Tu respuesta a Boxy"
          style={tema.estilo(styles.textInput)}
          placeholder={
            confirmacion
              ? "sí / no, o escribilo de nuevo"
              : pregunta?.placeholder || "Escribí tu respuesta..."
          }
          placeholderTextColor={tema.color("#8A8880")}
          value={texto}
          onChangeText={onCambiarTexto}
          editable={!deshabilitado}
          keyboardType={
            confirmacion ? "default" : pregunta?.keyboardType || "default"
          }
          returnKeyType="send"
          onSubmitEditing={onEnter}
        />

        <TouchableOpacity
          style={tema.estilo([
            styles.sendButton,
            envioDeshabilitado
              ? styles.sendButtonDisabled
              : styles.sendButtonActive,
          ])}
          accessibilityRole="button"
          aria-disabled={envioDeshabilitado}
          accessibilityLabel="Enviar mensaje a Boxy"
          disabled={envioDeshabilitado}
          onPress={onEnviar}
        >
          <Icono
            nombre="send"
            size={20}
            color={tema.color(envioDeshabilitado ? "#BFCAC2" : "#1D2321")}
          />
        </TouchableOpacity>
      </View>

      {pregunta?.optional && !confirmacion ? (
        <TouchableOpacity
          style={tema.estilo(styles.skipButton)}
          disabled={deshabilitado}
          onPress={onSaltear}
        >
          <Text style={tema.estilo(styles.skipButtonText)}>Saltar este dato</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
