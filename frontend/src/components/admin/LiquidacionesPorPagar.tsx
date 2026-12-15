import React, { useState, useRef } from "react";
import PanelPendientes, { usePendientes } from "./PanelPendientes";
import { Text, TextInput, View } from "react-native";
import { useTema } from "../../hooks/useTema";
import { DISENO as D, RADIOS } from "../../theme/diseno";
import Boton from "../Boton";
import { TextoAdmin } from "./ElementosAdmin";
import { formatearARS } from "../../helpers/formato";
import { formatearCuit } from "../../helpers/datosBancarios";
import {
  liquidacionesPorPagar,
  marcarLiquidacionPagada,
} from "../../services/cobrosService";

type Navegacion = { addListener: (evento: "focus" | "blur", accion: () => void) => () => void };

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit" });

export default function LiquidacionesPorPagar({ navigation, version = 0 }: { navigation: Navegacion; version?: number }) {
  const tema = useTema();
  const { datos, panel, confirmar } = usePendientes(navigation, version, liquidacionesPorPagar);
  const lista = datos?.liquidaciones ?? [];
  const proveedor = datos?.proveedor;
  const [visible, setVisible] = useState<string | null>(null);
  const bloqueo = useRef(false);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [referencia, setReferencia] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const total = lista.filter((l) => l.disponible).reduce((s, l) => s + l.monto, 0);

  const registrar = async (codigo: string) => {
    if (bloqueo.current) return;
    bloqueo.current = true;
    setGuardando(true);
    setError("");
    const r = await marcarLiquidacionPagada(codigo, referencia.trim()).catch(() => ({ exito: false as const, error: "No pudimos confirmar el registro. Actualizá la lista antes de reintentar." }));
    bloqueo.current = false;
    setGuardando(false);
    if (!r.exito) {
      setError(r.error);
      return;
    }
    setAbierta(null);
    setReferencia("");
    confirmar((r) => ({ ...r, liquidaciones: r.liquidaciones.filter((l) => l.codigo !== codigo) }), "Pago registrado.");
    setVisible(null);
  };

  if ((!panel.abierto || panel.cargando) && (visible !== null || abierta !== null || referencia !== "")) {
    setVisible(null);
    setAbierta(null);
    setReferencia("");
  }

  return (
    <PanelPendientes {...panel} titulo="Liquidaciones a choferes" cantidad={lista.length} icono="wallet"
      resumen={total > 0 ? formatearARS(total) + " disponibles" : undefined}
    >
      <TextoAdmin tipo="muted">
        {proveedor === "manual"
          ? "No hay un proveedor de transferencias configurado: transferí desde el banco a la cuenta de cada chofer y registrá el número de operación."
          : "Se transfieren solas. Acá quedan las que esperan el plazo de reclamo o fallaron."}
      </TextoAdmin>
      {lista.map((l) => (
        <View key={l.codigo} style={tema.estilo({ padding: 12, borderRadius: RADIOS.tarjeta, backgroundColor: D.profundo, gap: 6 })}>
          <View style={tema.estilo({ flexDirection: "row", justifyContent: "space-between", gap: 8, flexWrap: "wrap" })}>
            <TextoAdmin style={{ fontFamily: D.medio }}>
              {l.choferNombre} ({l.choferCodigo})
            </TextoAdmin>
            <TextoAdmin style={{ color: D.amarillo, fontFamily: D.medio }}>{formatearARS(l.monto)}</TextoAdmin>
          </View>
          <TextoAdmin tipo="muted">
            {l.envioCodigo ?? l.codigo} · {l.disponible ? "disponible" : `desde el ${fecha(l.disponibleEn)}`}
            {l.estado === "fallida" && l.error ? ` · falló: ${l.error}` : ""}
          </TextoAdmin>
          {l.cuentaCobro ? (
            <>
              <Boton secundario texto={visible === l.codigo ? "Ocultar cuenta" : l.cuentaCobro.tipo + " •••• " + l.cuentaCobro.cbuCvu.slice(-4) + " · Ver cuenta"}
                onPress={() => setVisible(visible === l.codigo ? null : l.codigo)} />
              {visible === l.codigo && <Text selectable style={tema.estilo({ color: D.texto, fontFamily: D.cuerpo, fontSize: 14 })}>
              {l.cuentaCobro.tipo} {l.cuentaCobro.cbuCvu} · {l.cuentaCobro.titular} · CUIT {formatearCuit(l.cuentaCobro.cuit)}
            </Text>}
            </>
          ) : (
            <TextoAdmin tipo="muted">El chofer todavía no cargó su cuenta de cobro.</TextoAdmin>
          )}
          {abierta === l.codigo ? (
            <View style={tema.estilo({ gap: 8 })}>
              <TextInput
                accessibilityLabel="Número de operación de la transferencia"
                placeholder="Número de operación"
                placeholderTextColor={tema.color("#9DA8A1")}
                editable={!guardando}
                value={referencia}
                onChangeText={setReferencia}
                style={tema.estilo({
                  minHeight: 48,
                  borderRadius: RADIOS.input,
                  borderWidth: 1,
                  borderColor: "#57645B",
                  color: "#FFF",
                  paddingHorizontal: 12,
                  fontFamily: D.cuerpo,
                  fontSize: 16,
                })}
              />
              {error ? (
                <Text accessibilityRole="alert" style={tema.estilo({ color: "#FF9E9E", fontFamily: D.medio, fontSize: 13 })}>
                  {error}
                </Text>
              ) : null}
              <View style={tema.estilo({ flexDirection: "row", gap: 8, flexWrap: "wrap" })}>
                <Boton texto="Registrar pago" ocupado={guardando} disabled={referencia.trim().length < 3} onPress={() => void registrar(l.codigo)} />
                <Boton texto="Cancelar" disabled={guardando} secundario onPress={() => setAbierta(null)} />
              </View>
            </View>
          ) : (
            l.cuentaCobro &&
            l.disponible &&
            l.estado !== "en_proceso" && (
              <Boton
                texto="Ya lo transferí" disabled={guardando}
                secundario
                onPress={() => {
                  setAbierta(l.codigo);
                  setReferencia("");
                  setError("");
                }}
              />
            )
          )}
        </View>
      ))}
    </PanelPendientes>
  );
}
