import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTema } from "../hooks/useTema";
import { fechaLarga } from "../helpers/detalleEnvio";
import { impago, type Viaje } from "../services/viajesService";
import { DISENO as D, RADIOS } from "../theme/diseno";
import Transicion from "./Transicion";
import Boton from "./Boton";
import Icono from "./Icono";

interface TarjetaProps {
  viaje: Viaje;
  onPress: () => void;
  onVerMapa?: () => void;
  onPagar?: () => void;
  verificando: boolean;
  bloqueado: boolean;
}

function tonoEstado(estado: Viaje["estado"]) {
  if (estado === "Entregado") return "exito";
  if (estado === "Cancelado" || estado === "Pago rechazado") return "error";
  if (estado === "Reembolsado" || estado === "Estado no disponible") return "secundario";
  return "acento";
}

function plazoOferta(estado: Viaje["estado"], fecha: string | null) {
  return estado === "Buscando chofer" ? fecha : null;
}

export default function TarjetaViaje({
  viaje: { envio: e, estado }, onPress, onVerMapa, onPagar, verificando, bloqueado,
}: TarjetaProps) {
  const { colores, estilo } = useTema();
  const color = colores[tonoEstado(estado)];
  const plazo = impago(e) ? e.pagoVenceEn : plazoOferta(estado, e.ofertaVenceEn);
  const accion = estado === "Pago rechazado" ? "Reintentar pago" : "Retomar pago";
  const chofer = e.choferNombre || e.choferCodigo || (e.choferId != null ? "Nombre no disponible" : "Sin asignar");
  return (
    <Transicion cambio={estado} style={s.card}>
      <View style={s.row}>
        <Text selectable style={estilo(s.title)}>{e.codigo}</Text>
        <Text style={[s.title, { color }]}>{estado}</Text>
      </View>
      <View style={s.route}>
        <Icono nombre={e.vehiculoNombre?.includes("Moto") ? "truck" : "box"} color={colores.acento} size={22} />
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={estilo(s.text)}>Desde <Text style={estilo(s.title)}>{e.origen}</Text></Text>
          <Text style={estilo(s.text)}>Hasta <Text style={estilo(s.title)}>{e.destino}</Text></Text>
        </View>
      </View>
      <View style={s.row}>
        <Text style={estilo(s.text)}>Chofer · {chofer}</Text>
        <Text style={estilo(s.title)}>
          {Number.isFinite(e.precio) ? e.precio.toLocaleString("es-AR", { minimumFractionDigits: 2 }) + " " + e.moneda : "—"}
        </Text>
      </View>
      {plazo && Number.isFinite(Date.parse(plazo)) && (
        <Text style={estilo(s.text)}>
          {impago(e) ? "Plazo de pago" : "Oferta hasta"} · {fechaLarga(plazo)}
        </Text>
      )}
      {estado === "Pago en procesamiento" && (
        <Text style={estilo(s.text)}>Esperá la confirmación antes de volver a pagar.</Text>
      )}
      <View style={s.row}>
        <View style={s.action}><Boton secundario texto="Ver detalle" onPress={onPress} /></View>
        {onVerMapa && <View style={s.action}><Boton texto="Seguimiento" onPress={onVerMapa} /></View>}
        {onPagar && (
          <View style={s.action}>
            <Boton texto={verificando ? "Verificando…" : accion}
              onPress={onPagar} ocupado={verificando} disabled={bloqueado} />
          </View>
        )}
      </View>
    </Transicion>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: D.superficie, borderRadius: RADIOS.tarjeta, borderColor: D.borde, borderWidth: 1,
    padding: 16, gap: 14, marginBottom: 14, boxShadow: "0 3px 8px rgba(0,0,0,0.08)",
  },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 },
  route: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontFamily: D.titulo, fontSize: 14, color: D.texto, flexShrink: 1 },
  text: { fontFamily: "DMSans_500Medium", fontSize: 15, color: D.secundario, flexShrink: 1 },
  action: { flexGrow: 1, flexBasis: 160, flexShrink: 1 },
});
