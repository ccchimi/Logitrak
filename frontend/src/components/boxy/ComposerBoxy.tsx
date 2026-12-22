import { useTema } from "../../hooks/useTema";
import React from "react";
import { Platform, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { styles } from "../../styles/SolicitudEnvioStyles";
import { CampoChat, Accion } from "../Conversacion";
import { enterEnvia } from "../../helpers/teclado";
import Icono from "../Icono";
import { BOT_META } from "../../services/botLogistica";
import {
  CampoEnvio,
  ChatStep,
  ConfirmacionPendiente,
  NOMBRE_CAMPO,
} from "../../helpers/pasosSolicitudEnvio";

type Props = {
  revision?: boolean;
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
  return pregunta ? `Respondé a ${BOT_META.nombre}` : "Revisá tu envío";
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
  revision = false,
  sugerencias = [],
  onElegirSugerencia = () => undefined,
  correccion = null,
  onCancelarCorreccion = () => undefined,
}: Props) {
  const mostrarSaltear = !revision && pregunta?.optional && !confirmacion && !correccion;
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
        <ScrollView horizontal keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, marginBottom: 8 }} contentContainerStyle={{ gap: 8 }} accessibilityLabel="Opciones de Boxy">
          {sugerencias.map((s) => (
            <Accion
              key={s}
              style={tema.estilo(styles.sugerenciaBoton)}
              accessibilityRole="button"
              accessibilityLabel={`Usar ${s}`}
              disabled={deshabilitado}
              onPress={() => onElegirSugerencia(s)}
            >
              <Text style={tema.estilo(styles.sugerenciaTexto)}>{s}</Text>
            </Accion>
          ))}
        </ScrollView>
      ) : null}

      <View style={tema.estilo(styles.inputRow)}>
        <CampoChat
          submitBehavior="submit"
          // En la web Enter envía sin sacar el foco del campo (antes lo soltaba
          // y en el celular el teclado se cerraba después de cada respuesta).
          onKeyPress={(e) => enterEnvia(e, onEnter, Platform.OS)}
          accessibilityLabel="Tu respuesta a Boxy"
          style={styles.textInput}
          placeholder={
            confirmacion
              ? "sí / no, o escribilo de nuevo"
              : pregunta?.placeholder || "Escribí tu respuesta..."
          }
          placeholderTextColor={tema.color("#B3BEB6")}
          value={texto}
          onChangeText={onCambiarTexto}
          // Se puede seguir escribiendo mientras Boxy responde (el envío queda
          // bloqueado): si el campo se deshabilitara perdería el foco y el
          // teclado del teléfono se cerraría en cada respuesta.
          editable={Boolean(pregunta) || revision}
          maxLength={500}
          keyboardType="default"
          returnKeyType="send"
          onSubmitEditing={onEnter}
        />

        <Accion
          style={[
            styles.sendButton,
            envioDeshabilitado
              ? styles.sendButtonDisabled
              : styles.sendButtonActive,
          ]}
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
        </Accion>
      </View>

      {correccion ? (
        <Accion
          style={tema.estilo([styles.skipButton, styles.cancelarCorreccion])}
          accessibilityRole="button"
          disabled={deshabilitado}
          onPress={onCancelarCorreccion}
        >
          <Text style={tema.estilo(styles.skipButtonText)}>Cancelar corrección</Text>
        </Accion>
      ) : null}

      {mostrarSaltear ? (
        <Accion
          style={tema.estilo(styles.skipButton)}
          disabled={deshabilitado}
          onPress={onSaltear}
        >
          <Text style={tema.estilo(styles.skipButtonText)}>Saltar este dato</Text>
        </Accion>
      ) : null}
    </View>
  );
}
