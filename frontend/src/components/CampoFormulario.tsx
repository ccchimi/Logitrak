import { useTema } from "../hooks/useTema";
import React, { forwardRef, useId, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from "react-native";
import { DISENO as D, RADIOS } from "../theme/diseno";
import Icono, { NombreIcono } from "./Icono";
import type { RefTextInput } from "../types/refs";

type Props = TextInputProps & {
  label: string;
  revelarClave?: boolean;
  apilado?: boolean;
  error?: string;
  ayuda?: string;
  obligatorio?: boolean;
  icono?: NombreIcono;
};
const CampoFormulario = forwardRef<RefTextInput, Props>(function CampoFormulario(
  { label, revelarClave, apilado, error, ayuda, obligatorio, icono, style, onFocus, onBlur, ...props },
  ref,
) {
  const tema = useTema();
  const [visible, setVisible] = useState(false);
  const id = useId();
  const [foco, setFoco] = useState(false);
  return (
    <View style={[s.group, !apilado && !revelarClave && s.columna]}>
      <Text nativeID={`${id}-label`} style={tema.estilo(s.label)}>
        {label}
        {obligatorio && <Text style={tema.estilo(s.required)}> *</Text>}
      </Text>
      <View testID="campo-logitrak" style={[
        s.field,
        tema.claro && { backgroundColor: tema.colores.campo, borderColor: "#738578" },
        !!error && { borderColor: tema.colores.error },
        foco && { borderColor: tema.colores.acento, borderWidth: 2, paddingHorizontal: 11, paddingVertical: 0 },
        props.editable === false && { opacity: 0.65 },
      ]}>
        {icono && (
          <Icono
            nombre={icono}
            size={20}
            color={tema.color(foco ? D.amarillo : "#ADB6B0")}
          />
        )}
        <TextInput
          ref={ref}
          {...props}
          secureTextEntry={revelarClave ? !visible : props.secureTextEntry}
          accessibilityLabel={`${label}${obligatorio ? ", obligatorio" : ""}`}
          accessibilityHint={error || ayuda || props.accessibilityHint}
          aria-labelledby={`${id}-label`}
          aria-describedby={error || ayuda ? `${id}-help` : undefined}
          aria-invalid={!!error}
          aria-required={obligatorio}
          placeholderTextColor={tema.color("#9DA8A1")}
          style={tema.estilo([s.input, style])}
          onFocus={(e) => {
            setFoco(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFoco(false);
            onBlur?.(e);
          }}
        />
        {revelarClave && (
          <Pressable accessibilityRole="button" disabled={props.editable === false}
            accessibilityLabel={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
            onPress={() => setVisible(v => !v)}
            style={({ pressed }) => ({ minHeight: 44, minWidth: 44, justifyContent: "center", opacity: pressed ? 0.6 : 1 })}>
            <Text style={tema.estilo(s.toggle)}>{visible ? "Ocultar" : "Mostrar"}</Text>
          </Pressable>
        )}
      </View>
      {(error || ayuda) && (
        <Text
          accessibilityRole={error ? "alert" : undefined}
          nativeID={`${id}-help`}
          accessibilityLiveRegion={error ? "polite" : "none"}
          style={tema.estilo([s.help, !!error && s.error])}
        >
          {error || ayuda}
        </Text>
      )}
    </View>
  );
});
export default CampoFormulario;
const s = StyleSheet.create({
  // En web, flex: 0 implica una base de 0%. Los campos apilados necesitan su altura natural.
  group: { minWidth: 0, gap: 8, flexShrink: 0 },
  columna: { flex: 1 },
  label: { color: "#E9EFEB", fontFamily: D.medio, fontSize: 14 },
  required: { color: D.amarillo },
  field: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 1,
    backgroundColor: D.campoOscuro,
    borderRadius: RADIOS.input,
    borderWidth: 1,
    borderColor: "#898989",
  },
  toggle: { color: D.amarillo, fontFamily: D.titulo, fontSize: 13 },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    color: "#FFF",
    fontFamily: D.cuerpo,
    fontSize: 16,
    paddingVertical: 12,
  },
  help: {
    color: "#B8C2BB",
    fontFamily: D.cuerpo,
    fontSize: 12,
    lineHeight: 19,
  },
  error: { color: "#FFABAB" },
});
