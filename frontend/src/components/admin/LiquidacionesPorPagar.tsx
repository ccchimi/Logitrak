import React, { useCallback, useEffect, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { useTema } from "../../hooks/useTema";
import { DISENO as D } from "../../theme/diseno";
import Boton from "../Boton";
import { PanelAdmin, TextoAdmin } from "./ElementosAdmin";
import { formatearARS } from "../../helpers/formato";
import { formatearCuit } from "../../helpers/datosBancarios";
import {
  liquidacionesPorPagar,
  marcarLiquidacionPagada,
  type LiquidacionAdmin,
} from "../../services/cobrosService";

type Navegacion = { addListener: (evento: "focus", accion: () => void) => () => void };

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit" });

/**
 * Lo que se les debe a los choferes. Con un proveedor de transferencias
 * configurado se paga solo y acá aparecen solo las que fallaron; sin
 * proveedor ("manual"), el admin transfiere desde el banco y lo registra.
 * Se muestra solo si hay alguna.
 */
export default function LiquidacionesPorPagar({ navigation, version = 0 }: { navigation: Navegacion; version?: number }) {
  const tema = useTema();
  const [lista, setLista] = useState<LiquidacionAdmin[]>([]);
  const [proveedor, setProveedor] = useState("manual");
  const [abierta, setAbierta] = useState<string | null>(null);
  const [referencia, setReferencia] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(() => {
    void liquidacionesPorPagar().then((r) => {
      if (!r) return;
      setLista(r.liquidaciones);
      setProveedor(r.proveedor);
    });
  }, []);

  useEffect(() => {
    cargar();
    return navigation.addListener("focus", cargar);
  }, [cargar, navigation, version]);

  if (lista.length === 0) return null;

  const total = lista.filter((l) => l.disponible).reduce((s, l) => s + l.monto, 0);

  const registrar = async (codigo: string) => {
    if (guardando) return;
    setGuardando(true);
    setError("");
    const r = await marcarLiquidacionPagada(codigo, referencia.trim());
    setGuardando(false);
    if (!r.exito) {
      setError(r.error);
      return;
    }
    setAbierta(null);
    setReferencia("");
    setLista((ls) => ls.filter((l) => l.codigo !== codigo));
  };

  return (
    <PanelAdmin style={{ borderColor: "rgba(255,222,0,0.45)", gap: 10 }}>
      <TextoAdmin tipo="heading">
        {lista.length === 1 ? "1 pago a chofer" : `${lista.length} pagos a choferes`}
        {total > 0 ? ` · ${formatearARS(total)} para transferir ya` : ""}
      </TextoAdmin>
      <TextoAdmin tipo="muted">
        {proveedor === "manual"
          ? "No hay un proveedor de transferencias configurado: transferí desde el banco a la cuenta de cada chofer y registrá el número de operación."
          : "Se transfieren solas. Acá quedan las que esperan el plazo de reclamo o fallaron."}
      </TextoAdmin>
      {lista.map((l) => (
        <View key={l.codigo} style={tema.estilo({ padding: 12, borderRadius: 12, backgroundColor: D.profundo, gap: 6 })}>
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
            <Text selectable style={tema.estilo({ color: D.texto, fontFamily: D.cuerpo, fontSize: 14 })}>
              {l.cuentaCobro.tipo} {l.cuentaCobro.cbuCvu} · {l.cuentaCobro.titular} · CUIT {formatearCuit(l.cuentaCobro.cuit)}
            </Text>
          ) : (
            <TextoAdmin tipo="muted">El chofer todavía no cargó su cuenta de cobro.</TextoAdmin>
          )}
          {abierta === l.codigo ? (
            <View style={tema.estilo({ gap: 8 })}>
              <TextInput
                accessibilityLabel="Número de operación de la transferencia"
                placeholder="Número de operación"
                placeholderTextColor={tema.color("#9DA8A1")}
                value={referencia}
                onChangeText={setReferencia}
                style={tema.estilo({
                  minHeight: 48,
                  borderRadius: 10,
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
                <Boton texto="Cancelar" secundario onPress={() => setAbierta(null)} />
              </View>
            </View>
          ) : (
            l.cuentaCobro &&
            l.disponible &&
            l.estado !== "en_proceso" && (
              <Boton
                texto="Ya lo transferí"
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
    </PanelAdmin>
  );
}
