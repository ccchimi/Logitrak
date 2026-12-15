import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { estadoDeCupon, textoVencimiento, venceProntoCupon } from "../../helpers/cupones";
import { useTema } from "../../hooks/useTema";
import type { Cupon } from "../../services/cuponesService";
import { DISENO as D, RADIOS } from "../../theme/diseno";
import Icono from "../Icono";
import Transicion from "../Transicion";
import { Accion, s } from "./Elementos";

const estados = { activo: "Disponible", usado: "Utilizado", vencido: "Vencido" };

export default function TarjetaCupon({ cupon, doble, usar, soporte }: {
  cupon: Cupon;
  doble: boolean;
  usar: () => void;
  soporte: () => void;
}) {
  const tema = useTema();
  const [abierto, setAbierto] = useState(false);
  const estado = estadoDeCupon(cupon);
  const activo = estado === "activo";
  const pronto = venceProntoCupon(cupon);
  const color = activo ? tema.colores.acento : tema.colores.secundario;
  const fecha = cupon.venceEn && new Date(cupon.venceEn).toLocaleDateString("es-AR", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });
  const envio = cupon.usadoEnvioCodigo ? " en el envío " + cupon.usadoEnvioCodigo : "";
  const ayuda = {
    activo: "Iniciá un envío con Boxy. Al pagar, podés cambiar o quitar el cupón. Se usa una sola vez y, si se devuelve el pago, vuelve a estar disponible hasta su vencimiento.",
    usado: "Ya usaste este cupón" + envio + ".",
    vencido: "Este cupón venció y ya no se puede aplicar.",
  };
  const detalle = abierto ? "Cerrar" : "Ver detalles";
  return (
    <View testID={"cupon-" + cupon.codigo} style={[tema.estilo(s.tarjeta), { width: doble ? "48.5%" : "100%" }]}>
      <View style={s.fila}>
        <Icono nombre={cupon.motivo.toLowerCase().includes("cumple") ? "cake" : "ticket"} color={color} />
        <Text style={[s.titulo, { color }]}>{estados[estado]}</Text>
      </View>
      <View style={s.fila}>
        <Text style={[est.porcentaje, { color }]}>{cupon.descuentoPct}%</Text>
        <Text style={tema.estilo(s.cuerpo)}>de descuento</Text>
      </View>
      <Text style={tema.estilo(s.titulo)}>{cupon.motivo}</Text>
      <View style={[est.codigo, { backgroundColor: tema.colores.fondo }]}>
        <Text style={tema.estilo(s.cuerpo)}>Código</Text>
        <Text selectable style={tema.estilo(s.titulo)}>{cupon.codigo}</Text>
      </View>
      {fecha && <Text style={tema.estilo(s.cuerpo)}>Vencimiento · {fecha}</Text>}
      {(pronto || estado === "usado") && <Text style={[s.cuerpo, { color, fontFamily: D.titulo }]}>
        {textoVencimiento(cupon)}
      </Text>}
      <View style={[s.fila, est.pie, { borderColor: tema.colores.borde }]}>
        <Accion texto={detalle} etiqueta={detalle + " de " + cupon.codigo}
          expandido={abierto} accion={() => setAbierto(!abierto)} />
        {activo && <Accion texto="Usar en un envío" etiqueta={"Usar en un envío el cupón " + cupon.codigo}
          principal accion={usar} />}
      </View>
      {abierto && <Transicion style={{ gap: 10 }}>
        <Text style={tema.estilo(s.cuerpo)}>
          {ayuda[estado]}
        </Text>
        <Accion texto="Consultar con soporte" accion={soporte} />
      </Transicion>}
    </View>
  );
}

const est = StyleSheet.create({
  porcentaje: { fontFamily: D.negrita, fontSize: 36, flexShrink: 1 },
  codigo: { ...s.fila, padding: 12, borderRadius: RADIOS.etiqueta, justifyContent: "space-between" },
  pie: { marginTop: "auto", paddingTop: 14, borderTopWidth: 1, borderStyle: "dashed", justifyContent: "space-between" },
});
