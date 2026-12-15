import React, { useEffect, useState } from "react";
import { Text } from "react-native";
import { useTema } from "../../hooks/useTema";
import { estadoVisible, puedePagar } from "../../services/viajesService";
import type { DetalleEnvio } from "../../services/enviosService";
import { fechaLarga } from "../../helpers/detalleEnvio";
import { COLORS, styles } from "../../styles/DetalleEnvioStyles";
import Boton from "../Boton";
import { Tarjeta } from "./Piezas";

type Props = {
  datos: DetalleEnvio;
  usuarioId?: number;
  faltaValorar: boolean;
  navigation: { navigate: (pantalla: string, parametros: object) => void };
};

export default function ProximoPaso({ datos, usuarioId, faltaValorar, navigation }: Props) {
  const tema = useTema();
  const { envio, pagos } = datos;
  const estado = estadoVisible(envio, pagos);
  const limite = Date.parse(envio.pagoVenceEn ?? "");
  const [ahora, actualizar] = useState(Date.now);
  useEffect(() => {
    if (!Number.isFinite(limite) || limite <= ahora) return;
    const timer = setTimeout(() => actualizar(Date.now()), Math.min(2147483647, Math.max(0, limite - Date.now())));
    return () => clearTimeout(timer);
  }, [limite, ahora]);
  const vencido = limite <= ahora && (estado === "Pendiente de pago" || estado === "Pago rechazado");
  const pagar = puedePagar({ envio, estado }, usuarioId);
  const mapa = ["Buscando chofer", "Chofer asignado", "En viaje"].includes(estado);
  const seguimiento = { envioCodigo: envio.codigo, referencia: envio.codigo, origen: envio.origen,
    destino: envio.destino, producto: envio.descripcionCarga, vehiculo: envio.vehiculoNombre, precio: envio.precio };
  const ayuda: Partial<Record<typeof estado, string>> = {
    "Pago en procesamiento": "Esperá la confirmación antes de volver a pagar.",
    "Buscando chofer": "Cuando un chofer acepte el viaje, vas a ver sus datos acá.",
    "Chofer asignado": datos.chat?.abierto ? "Coordiná el retiro desde el chat del envío." : "Consultá el recorrido y los datos del chofer.",
    "En viaje": datos.entrega?.pin && !datos.entrega.pinBloqueado ? "Compartí el PIN solo con quien recibe la carga." : "Consultá el recorrido hasta la entrega.",
    "Entregado": faltaValorar ? "Ya podés calificar al chofer." : "Consultá el historial de la entrega.",
    "Cancelado": "Revisá el historial y el estado del pago.",
    "Reembolsado": "Consultá la devolución en el detalle del pago.",
  };
  let mensaje = ayuda[estado];
  if (vencido) mensaje = "Venció el plazo para pagar este envío.";
  if (pagar) mensaje = envio.pagoVenceEn
    ? `Pagá antes del ${fechaLarga(envio.pagoVenceEn)}.`
    : "Completá el pago para iniciar la búsqueda de chofer.";
  if (!mensaje) return null;
  return (
    <Tarjeta titulo={vencido ? "Plazo vencido" : "Próximo paso"} estilo={{ borderColor: COLORS.borderAccent }}>
      <Text style={tema.estilo([styles.vacio, { textAlign: "left", marginBottom: mapa || pagar ? 14 : 0 }])}>{mensaje}</Text>
      {pagar && <Boton texto={estado === "Pago rechazado" ? "Reintentar pago" : "Continuar al pago"}
        onPress={() => navigation.navigate("Pago", { envioCodigo: envio.codigo, monto: envio.precio, moneda: envio.moneda, seguimiento })} />}
      {mapa && <Boton texto="Ver seguimiento" onPress={() => navigation.navigate("Seguimiento", seguimiento)} />}
    </Tarjeta>
  );
}
