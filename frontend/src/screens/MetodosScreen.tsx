import React from "react";
import { ScrollView, Text, useWindowDimensions, View } from "react-native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import BoxyMark from "../components/BoxyMark";
import Icono, { type NombreIcono } from "../components/Icono";
import ActividadPagos from "../components/pago/ActividadPagos";
import { useTema } from "../hooks/useTema";
import { estilosMetodos as s } from "../styles/MetodosStyles";

export type NavegacionPagos = NativeStackNavigationProp<{
  SolicitudEnvio: undefined;
  DetalleEnvio: { codigo: string };
  Pago: {
    envioCodigo: string;
    monto: number;
    moneda: string;
    seguimiento: {
      envioCodigo: string;
      referencia: string;
      origen: string;
      destino: string;
      producto: string | null;
      vehiculo: string | null;
      precio: number;
    };
  };
}>;

function Opcion({ icono, titulo, texto }: {
  icono: NombreIcono;
  titulo: string;
  texto: string;
}) {
  const { estilo, colores } = useTema();
  return (
    <View style={estilo([s.panel, s.opcion])}>
      <View style={s.icono}>
        <Icono nombre={icono} color={colores.acento} size={23} />
      </View>
      <View style={s.flex}>
        <Text accessibilityRole="header" style={estilo(s.nombre)}>{titulo}</Text>
        <Text style={estilo(s.texto)}>{texto}</Text>
      </View>
    </View>
  );
}

export default function MetodosScreen({ navigation }: { navigation: NavegacionPagos }) {
  const { estilo } = useTema();
  const { width, height, fontScale } = useWindowDimensions();
  const ancho = width - (width >= 900 ? 160 : 0);
  const horizontal = ancho >= 820 * Math.max(fontScale, 1);
  const compacto = ancho < 600 || height < 500;
  return (
    <ScrollView
      contentContainerStyle={[s.contenido, compacto && { padding: 16 }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={s.bloque}>
        <View style={s.fila}>
          <View style={s.flex}>
            <Text accessibilityRole="header" style={estilo([s.titulo, compacto && { fontSize: 24 }])}>
              Métodos de pago
            </Text>
            <Text style={estilo(s.texto)}>
              Elegí un envío pendiente, revisá el importe y seleccioná cómo pagar.
            </Text>
          </View>
          {ancho >= 480 && <BoxyMark size={compacto ? 58 : 84} />}
        </View>
        <View style={[s.opciones, horizontal && s.horizontal]}>
          <Opcion icono="wallet" titulo="Mercado Pago"
            texto="Escaneá el QR con Mercado Pago o MODO. Si ves la opción de simular, es un pago de prueba." />
          <Opcion icono="card" titulo="Débito o crédito"
            texto="Solo para pruebas. Usá una tarjeta de prueba y evitá ingresar datos reales." />
          <Opcion icono="lock" titulo="Métodos guardados"
            texto="Logitrak todavía no permite guardar tarjetas. Elegí el método en cada envío." />
        </View>
        <ActividadPagos navigation={navigation} />
      </View>
    </ScrollView>
  );
}
