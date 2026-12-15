import React from "react";
import { View } from "react-native";
import type { PanelServidor } from "../../services/panelAdminService";
import type { FiltroEstadoAdmin } from "../../helpers/panelAdmin";
import { ChipAdmin, MetricaAdmin, TextoAdmin } from "./ElementosAdmin";

type Props = {
  panel: PanelServidor;
  ir: (estado?: FiltroEstadoAdmin, extra?: { atencion: "revision"; chofer?: "sin_asignar" }) => void;
};

export default function IndicadoresAdmin({ panel, ir }: Props) {
  const { ultimas24: h, totales: t, alertas: a } = panel;
  const delta = h.cambio > 0 ? `+${h.cambio}` : String(h.cambio);
  const porcentaje = h.porcentaje === null ? "" : ` (${h.porcentaje}%)`;
  const fila = { flexDirection: "row", flexWrap: "wrap", gap: 12 } as const;
  return (
    <>
      <View style={fila}>
        <MetricaAdmin destacado titulo="Pedidos · últimas 24 h" valor={h.actual} icono="box"
          nota={`${h.anterior} en las 24 h anteriores · ${delta}${porcentaje}. Ver todos por fecha de creación.`}
          onPress={() => ir()} />
        <MetricaAdmin titulo="Activos" valor={t.activos} icono="truck"
          nota="Asignados y en viaje" onPress={() => ir("activos")} />
        <MetricaAdmin titulo="Pendientes" valor={t.pendientes} icono="notifications"
          nota="En espera de pago o asignación" onPress={() => ir("pendiente")} />
        <MetricaAdmin titulo="Cancelados" valor={t.cancelados} icono="close"
          nota="Histórico completo" onPress={() => ir("cancelado")} />
        <MetricaAdmin titulo={`Entregados · ${panel.dias} días`} valor={t.entregadosPeriodo} icono="check"
          nota="Por fecha de entrega · Ver todo el historial de entregados" onPress={() => ir("entregado")} />
      </View>
      <View style={[fila, { alignItems: "center", justifyContent: "space-between" }]}>
        <TextoAdmin tipo="heading">Alertas operativas</TextoAdmin>
        <ChipAdmin texto="Revisar todas" onPress={() => ir("todos", { atencion: "revision" })} />
      </View>
      <View style={fila}>
        <MetricaAdmin titulo="Sin chofer" valor={a.sinChofer} icono="truck" destacado={a.sinChofer > 0}
          nota="Pedidos pagos sin asignar" onPress={() => ir("pendiente", { atencion: "revision", chofer: "sin_asignar" })} />
        <MetricaAdmin titulo="SLA vencido" valor={a.slaVencido} icono="notifications" destacado={a.slaVencido > 0}
          nota="Envíos activos fuera de plazo" onPress={() => ir("activos", { atencion: "revision" })} />
        <MetricaAdmin titulo="Ofertas vencidas" valor={a.ofertasVencidas} icono="ticket" destacado={a.ofertasVencidas > 0}
          nota="Ver pendientes en revisión, incluidos los que no tienen chofer"
          onPress={() => ir("pendiente", { atencion: "revision" })} />
      </View>
    </>
  );
}
