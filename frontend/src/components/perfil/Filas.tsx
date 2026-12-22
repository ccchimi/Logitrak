import React from "react";
import { Pressable, Text, View, type GestureResponderEvent } from "react-native";
import { useTema } from "../../hooks/useTema";
import Icono, { NombreIcono } from "../Icono";
import { limitacionEdicion, type CampoPerfil } from "../../services/perfilService";
import { s } from "./estilos";

interface PropsFila {
  icono: NombreIcono;
  titulo: string;
  detalle?: React.ReactNode;
  children?: React.ReactNode;
}

// Fila con ícono, título y detalle; a la derecha va lo que se pase como hijo.
export function FilaPerfil({ icono, titulo, detalle, children }: PropsFila) {
  const tema = useTema();
  return (
    <View style={tema.estilo(s.row)}>
      <View style={tema.estilo(s.icon)}>
        <Icono nombre={icono} size={22} />
      </View>
      <View style={s.rowText}>
        <Text style={tema.estilo(s.value)}>{titulo}</Text>
        {typeof detalle === "string" ? <Text style={tema.estilo(s.label)}>{detalle}</Text> : detalle}
      </View>
      {children}
    </View>
  );
}

interface PropsDato {
  campo: CampoPerfil;
  icono: NombreIcono;
  etiqueta: string;
  valor: string;
  onEditar: (campo: CampoPerfil, evento: GestureResponderEvent) => void;
}

function leyendaDeSoloLectura(campo: CampoPerfil): string {
  if (campo === "usuario") return "Solo lectura · Usalo para ingresar";
  if (campo === "nombreCompleto") return "Como figura en tu DNI · Cambio a través de soporte";
  return "Cambio a través de soporte";
}

export function DatoPerfil({ campo, icono, etiqueta, valor, onEditar }: PropsDato) {
  const tema = useTema();
  const [hover, setHover] = React.useState(false);
  const limitacion = limitacionEdicion(campo);
  const accion = valor ? "Editar" : "Agregar";
  const contenido = (
    <>
      <View style={tema.estilo(s.icon)}>
        <Icono nombre={icono} size={20} />
      </View>
      <View style={s.rowText}>
        <Text style={tema.estilo(s.label)}>{etiqueta}</Text>
        <Text selectable={!!limitacion} style={tema.estilo(s.value)}>{valor || "Sin registrar"}</Text>
        {limitacion && (
          <Text style={tema.estilo(s.label)}>
            {leyendaDeSoloLectura(campo)}
          </Text>
        )}
      </View>
    </>
  );
  if (limitacion) return <View style={tema.estilo(s.row)}>{contenido}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={campo === "contrasena" ? "Cambiar mi contraseña" : `${accion} ${etiqueta}, ${valor || "Sin registrar"}`}
      accessibilityHint="Requiere tu contraseña actual"
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      onPress={(evento) => onEditar(campo, evento)}
      style={({ pressed }) => [
        tema.estilo(s.row),
        (hover || pressed) && { backgroundColor: tema.claro ? tema.colores.campo : "#353535" },
        pressed && { opacity: 0.75 },
      ]}
    >
      {contenido}
      {valor ? <Icono nombre="edit" size={19} color={tema.colores.acento} />
        : <Text style={tema.estilo(s.step)}>Agregar</Text>}
    </Pressable>
  );
}
