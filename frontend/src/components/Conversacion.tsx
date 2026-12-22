import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, Platform, Pressable, ScrollView, Text, TextInput, View,
  type PressableProps, type TextInputProps, type StyleProp, type ViewStyle,
  useWindowDimensions,
} from "react-native";
import { useTema } from "../hooks/useTema";
import { useMovimientoReducido } from "../hooks/useMovimientoReducido";
import type { RefScrollView } from "../types/refs";
import { enterEnvia } from "../helpers/teclado";
import { CIERRE_TECLADO } from "../constants/teclado";
import { styles, COLORS } from "../styles/SoporteStyles";
import Icono from "./Icono";

type AccionProps = Omit<PressableProps, "style"> & { style?: StyleProp<ViewStyle> };

export function Accion({ style, disabled, ...props }: AccionProps) {
  const [foco, enfocar] = useState(false);
  const [hover, resaltar] = useState(false);
  const tema = useTema();
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      disabled={disabled}
      accessibilityState={{ disabled: !!disabled }}
      onFocus={() => enfocar(true)} onBlur={() => enfocar(false)}
      onHoverIn={() => resaltar(true)} onHoverOut={() => resaltar(false)}
      style={({ pressed }) => [
        tema.estilo(style),
        (hover || foco) && !disabled && { borderColor: tema.colores.acento, borderWidth: 2 },
        pressed && { opacity: 0.7 },
        disabled && styles.deshabilitado,
      ]}
    />
  );
}

export function Fecha({ texto }: { texto: string }) {
  const tema = useTema();
  return <Text style={tema.estilo(styles.fecha)}>{texto}</Text>;
}

type HiloProps = React.PropsWithChildren<{
  ultimo?: number | string;
  contentContainerStyle?: StyleProp<ViewStyle>;
}>;

export function Hilo({ ultimo, children, contentContainerStyle = styles.chat }: HiloProps) {
  const ref = useRef<RefScrollView>(null);
  const seguir = useRef(true);
  const ultimoY = useRef(0);
  const [pausa, guardarPausa] = useState<{ ultimo?: number | string } | null>(null);
  const nuevos = pausa !== null && ultimo != null && pausa.ultimo !== ultimo;
  const reducido = useMovimientoReducido();
  const ajustar = () => {
    if (seguir.current) ref.current?.scrollToEnd({ animated: false });
  };

  useEffect(() => {
    ajustar();
  }, [ultimo]);

  return (
    <View style={{ flex: 1, minHeight: 0 }}>
      <ScrollView
        ref={ref}
        accessibilityLabel="Historial de mensajes"
        style={{ flex: 1 }}
        contentContainerStyle={contentContainerStyle}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={CIERRE_TECLADO}
        onLayout={ajustar}
        onContentSizeChange={ajustar}
        scrollEventThrottle={32}
        onScroll={({ nativeEvent: { contentSize, layoutMeasurement, contentOffset } }) => {
          const y = contentOffset.y;
          const alFinal = contentSize.height - layoutMeasurement.height - y <= 56;
          // Solo deja de seguir los mensajes si la persona subió a leer. Si el
          // contenido creció de nuevo antes de que llegara este evento (Boxy
          // escribe en tandas), el final queda lejos pero nadie subió: se sigue.
          if (alFinal) seguir.current = true;
          else if (y < ultimoY.current) seguir.current = false;
          ultimoY.current = y;
          guardarPausa(prev => seguir.current ? null : prev ?? { ultimo });
        }}
      >
        {children}
      </ScrollView>
      {nuevos && (
        <Accion style={styles.nuevos} onPress={() => {
          seguir.current = true;
          guardarPausa(null);
          ref.current?.scrollToEnd({ animated: !reducido });
        }}>
          <Text accessibilityLiveRegion="polite" style={styles.nuevosTexto}>Mensajes nuevos ↓</Text>
        </Accion>
      )}
    </View>
  );
}

export function CampoChat({ style, value, ...props }: TextInputProps) {
  const tema = useTema();
  const [foco, enfocar] = useState(false);
  const [alto, medir] = useState(0);
  const { height, fontScale } = useWindowDimensions();
  const limite = Math.max(height < 500 ? 72 : 120, Math.ceil(26 * fontScale + 28));
  return (
    <TextInput
      multiline
      numberOfLines={Platform.OS === "web" ? 1 : undefined}
      placeholderTextColor={tema.colores.secundario}
      {...props}
      value={value}
      onFocus={() => enfocar(true)} onBlur={() => enfocar(false)}
      onContentSizeChange={e => medir(Math.ceil(e.nativeEvent.contentSize.height))}
      style={[tema.estilo(style ?? styles.entrada),
        { fontSize: 16, minWidth: 0 },
        !!value && alto > 52 && { minHeight: Math.min(limite, alto) },
        alto >= limite && { maxHeight: limite },
        foco && { borderColor: tema.colores.acento },
      ]}
    />
  );
}

type EntradaProps = {
  texto: string;
  cambiar: (valor: string) => void;
  enviando: boolean;
  adjunto: boolean;
  elegir: () => void;
  enviar: () => void;
  maxLength?: number;
  placeholder?: string;
  foto?: boolean;
};

export function Entrada({ texto, cambiar, enviando, adjunto, elegir, enviar, maxLength, placeholder, foto }: EntradaProps) {
  const deshabilitado = enviando || (!texto.trim() && !adjunto);
  return (
    <View style={styles.composerFila}>
      <Accion style={styles.botonIcono} disabled={enviando} onPress={elegir}
        accessibilityLabel={foto ? "Mandar una foto" : "Adjuntar foto o PDF"}>
        <Icono nombre={foto ? "camara" : "adjuntar"} size={22} />
      </Accion>
      {/* El campo sigue habilitado mientras se envía (el botón no): si se
          deshabilitara perdería el foco y el teclado del teléfono se cerraría. */}
      <CampoChat
        value={texto} onChangeText={cambiar}
        placeholder={placeholder ?? "Escribí un mensaje"} maxLength={maxLength}
        accessibilityLabel={foto ? "Mensaje" : "Tu mensaje"}
        onKeyPress={e => enterEnvia(e, enviar, Platform.OS)}
      />
      <Accion style={[styles.botonIcono, styles.enviar]} disabled={deshabilitado}
        accessibilityLabel={enviando ? "Enviando mensaje" : "Enviar mensaje"} onPress={enviar}>
        {enviando ? <ActivityIndicator color={COLORS.ink} /> : <Icono nombre="send" color={COLORS.ink} size={21} />}
      </Accion>
    </View>
  );
}
