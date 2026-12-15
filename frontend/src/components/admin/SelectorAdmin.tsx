import { RADIOS } from "../../theme/diseno";
import React, { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { useTema } from "../../hooks/useTema";
import { TextoAdmin } from "./ElementosAdmin";
import Dialogo from "../Dialogo";
import Boton from "../Boton";

export default function SelectorAdmin({
  etiqueta,
  valor,
  opciones,
  onChange,
}: {
  etiqueta: string;
  valor: string;
  opciones: { valor: string; texto: string }[];
  onChange: (valor: string) => void;
}) {
  const tema = useTema();
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const normalizar = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const termino = normalizar(busqueda.trim());
  const visibles = termino ? opciones.filter((o) => normalizar(o.texto).includes(termino)) : opciones;
  return (
    <View style={{ flexGrow: 1, flexBasis: 180, minWidth: 135, gap: 6 }}>
      <TextoAdmin tipo="muted">{etiqueta}</TextoAdmin>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${etiqueta}: ${opciones.find((o) => o.valor === valor)?.texto ?? "Todos"}`}
        accessibilityState={{ expanded: abierto }}
        onPress={() => { setBusqueda(""); setAbierto(true); }}
        style={{
          minHeight: 46,
          borderRadius: RADIOS.input,
          borderWidth: 1,
          borderColor: tema.colores.borde,
          padding: 12,
          backgroundColor: tema.colores.campo,
        }}
      >
        <TextoAdmin>
          {opciones.find((o) => o.valor === valor)?.texto ?? "Todos"} ▾
        </TextoAdmin>
      </Pressable>
      <Dialogo visible={abierto} titulo={etiqueta} ancho={480} alCerrar={() => setAbierto(false)}>
        <TextoAdmin tipo="heading">{etiqueta}</TextoAdmin>
        <View style={{ gap: 6 }}>
          {opciones.length > 8 && (
            <TextInput accessibilityLabel={`Buscar en ${etiqueta}`} placeholder="Buscar por nombre o código"
              placeholderTextColor={tema.colores.secundario} value={busqueda} onChangeText={setBusqueda}
              autoCorrect={false} style={{ color: tema.colores.texto, backgroundColor: tema.colores.campo, padding: 12, borderRadius: RADIOS.input, fontSize: 16 }} />
          )}
          {!visibles.length && <TextoAdmin>Sin coincidencias</TextoAdmin>}
          {abierto && visibles.map((o) => (
            <Pressable
              key={o.valor}
              accessibilityRole="button"
              accessibilityState={{ selected: o.valor === valor }}
              onPress={() => {
                onChange(o.valor);
                setAbierto(false);
              }}
              style={({ pressed }) => ({
                backgroundColor: pressed || o.valor === valor ? tema.colores.campo : "transparent",
                minHeight: 48,
                justifyContent: "center",
                borderWidth: 1,
                borderColor:
                  o.valor === valor
                    ? tema.colores.acento
                    : tema.colores.borde,
                borderRadius: RADIOS.navegacion,
                padding: 12,
              })}
            >
              <TextoAdmin>
                {o.texto}
                {o.valor === valor ? " ✓" : ""}
              </TextoAdmin>
            </Pressable>
          ))}
        </View>
        <Boton texto="Cerrar" secundario onPress={() => setAbierto(false)} />
      </Dialogo>
    </View>
  );
}
