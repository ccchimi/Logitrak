import React from "react";
import { Pressable, Text, View } from "react-native";
import { useTema } from "../../hooks/useTema";
import { DISENO as D, RADIOS } from "../../theme/diseno";
import type { ClaveDocumento } from "../../constants/legal";

/** Casilla para aceptar los términos y la política de privacidad al registrarse. */
export default function CasillaAceptacion({
  aceptado,
  alCambiar,
  alAbrir,
  error,
}: {
  aceptado: boolean;
  alCambiar: (valor: boolean) => void;
  alAbrir: (documento: ClaveDocumento) => void;
  error?: boolean;
}) {
  const tema = useTema();
  const enlace = (texto: string, documento: ClaveDocumento) => (
    <Text
      accessibilityRole="link"
      onPress={() => alAbrir(documento)}
      style={tema.estilo({ color: D.amarillo, textDecorationLine: "underline", fontFamily: D.medio })}
    >
      {texto}
    </Text>
  );
  return (
    <View style={tema.estilo({ flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 20 })}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel="Acepto los términos y condiciones y la política de privacidad"
        accessibilityState={{ checked: aceptado }}
        aria-checked={aceptado}
        onPress={() => alCambiar(!aceptado)}
        hitSlop={10}
        style={tema.estilo([
          {
            width: 26,
            height: 26,
            borderRadius: RADIOS.contenedor,
            borderWidth: 2,
            borderColor: error ? "#FF9E9E" : D.amarillo,
            alignItems: "center",
            justifyContent: "center",
            marginTop: 1,
          },
          aceptado && { backgroundColor: D.amarillo },
        ])}
      >
        {aceptado ? <Text style={tema.estilo({ color: D.profundo, fontFamily: D.negrita, fontSize: 16, lineHeight: 20 })}>✓</Text> : null}
      </Pressable>
      <Text style={tema.estilo({ flex: 1, color: "#E9EFEB", fontFamily: D.cuerpo, fontSize: 14, lineHeight: 22 })}>
        Leí y acepto los {enlace("términos y condiciones", "terminos")} y la{" "}
        {enlace("política de privacidad", "privacidad")}. Soy mayor de 18 años.
      </Text>
    </View>
  );
}
