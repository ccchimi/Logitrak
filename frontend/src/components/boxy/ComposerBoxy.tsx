import { useTema } from "../../hooks/useTema";
import React from "react";
import { Text, TextInput, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { styles } from "../../styles/SolicitudEnvioStyles";
import Icono from "../Icono";
import { BOT_META } from "../../services/botLogistica";
import {
  CampoEnvio,
  ChatStep,
  ConfirmacionPendiente,
  NOMBRE_CAMPO,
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
  /** Dato que se está corrigiendo (US-02); el campo viene con la respuesta anterior. */
  correccion?: CampoEnvio | null;
  onCancelarCorreccion?: () => void;
};

function titulo(pregunta: ChatStep | undefined, confirmacion: ConfirmacionPendiente | null, correccion: CampoEnvio | null) {
  if (confirmacion) return `Confirmá el dato a ${BOT_META.nombre}`;
  if (correccion) return `Corregí ${NOMBRE_CAMPO[correccion]}`;
  return pregunta ? `Respondé a ${BOT_META.nombre}` : "Conversación finalizada";
}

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
  correccion = null,
  onCancelarCorreccion = () => undefined,
}: Props) {
  const mostrarSaltear = pregunta?.optional && !confirmacion && !correccion;
  const tema = useTema();
  // En el teléfono el cuadro usa casi todo el ancho: con 42 px por lado el
  // campo quedaba angosto y el ejemplo se cortaba.
  const angosto = useWindowDimensions().width < 600;
  return (
    <View style={tema.estilo([styles.composerShell, angosto && styles.composerAngosto])}>
      <View style={tema.estilo(styles.inputMeta)}>
        <Text style={tema.estilo(styles.inputLabel)}>{titulo(pregunta, confirmacion, correccion)}</Text>

        {mostrarSaltear ? (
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
          placeholderTextColor={tema.color("#B3BEB6")}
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

      {correccion ? (
        <TouchableOpacity
          style={tema.estilo([styles.skipButton, styles.cancelarCorreccion])}
          accessibilityRole="button"
          disabled={deshabilitado}
          onPress={onCancelarCorreccion}
        >
          <Text style={tema.estilo(styles.skipButtonText)}>Cancelar corrección</Text>
        </TouchableOpacity>
      ) : null}

      {mostrarSaltear ? (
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
