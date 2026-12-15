import React from "react";
import PanelPendientes, { usePendientes } from "./PanelPendientes";
import { Pressable, View } from "react-native";
import { useTema } from "../../hooks/useTema";
import { DISENO as D, RADIOS } from "../../theme/diseno";
import { listarDevolucionesPendientes } from "../../services/pagosService";
import { formatearARS } from "../../helpers/formato";
import { TextoAdmin } from "./ElementosAdmin";

const METODO = { mercadopago: "Mercado Pago", modo: "MODO", tarjeta: "Tarjeta" } as const;

export default function DevolucionesPendientes({ navigation, version = 0 }: { navigation: any; version?: number }) {
  const tema = useTema();
  const { datos, panel } = usePendientes(navigation, version, listarDevolucionesPendientes);
  const pagos = datos ?? [];
  return (
    <PanelPendientes {...panel} titulo="Devoluciones pendientes" cantidad={pagos.length} icono="card"
    >
      <TextoAdmin tipo="muted">
        La pasarela no pudo devolver estos pagos. Hacé la devolución desde su panel y después registrala en el detalle del envío.
      </TextoAdmin>
      {pagos.map((p) => (
        <Pressable
          key={p.codigo}
          onPress={() => navigation.navigate("DetalleEnvio", { codigo: p.envioCodigo })}
          accessibilityRole="button"
          accessibilityLabel={`Abrir el envío ${p.envioCodigo}: devolver ${formatearARS(p.monto)} por ${METODO[p.metodo]}`}
          style={({ pressed }) =>
            tema.estilo([
              {
                padding: 12,
                borderRadius: RADIOS.tarjeta,
                backgroundColor: D.profundo,
                gap: 4,
                minHeight: 44,
              },
              pressed && { opacity: 0.7 },
            ])
          }
        >
          <View style={tema.estilo({ flexDirection: "row", justifyContent: "space-between", gap: 8, flexWrap: "wrap" })}>
            <TextoAdmin style={{ fontFamily: D.medio }}>
              {p.envioCodigo} · {p.codigo}
            </TextoAdmin>
            <TextoAdmin style={{ color: D.amarillo, fontFamily: D.medio }}>{formatearARS(p.monto)}</TextoAdmin>
          </View>
          <TextoAdmin tipo="muted">
            {METODO[p.metodo]}
            {p.real ? "" : " (sandbox)"}
            {p.duplicado ? " · cobro duplicado" : ""} · {p.motivo}
          </TextoAdmin>
        </Pressable>
      ))}
    </PanelPendientes>
  );
}
