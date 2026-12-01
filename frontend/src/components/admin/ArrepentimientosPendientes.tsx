import React, { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { useTema } from "../../hooks/useTema";
import { DISENO as D } from "../../theme/diseno";
import Boton from "../Boton";
import { PanelAdmin, TextoAdmin } from "./ElementosAdmin";
import {
  listarArrepentimientos,
  marcarArrepentimientoAtendido,
  type PedidoArrepentimiento,
} from "../../services/legalService";

type Navegacion = {
  navigate: (ruta: string, params?: object) => void;
  addListener: (evento: "focus", accion: () => void) => () => void;
};

function descripcion(p: PedidoArrepentimiento): string {
  const partes: string[] = [];
  if (!p.codigoEnvio) partes.push("Sin código de envío");
  else if (!p.envioEncontrado) partes.push(`${p.codigoEnvio} (no existe en el sistema)`);
  else partes.push(p.codigoEnvio);
  if (p.ticket) partes.push(`consulta ${p.ticket}`);
  if (p.detalle) partes.push(p.detalle);
  return partes.join(" · ");
}

const fecha = (iso: string) =>
  new Date(iso).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/**
 * Pedidos del botón de arrepentimiento sin atender. Se muestra solo si hay
 * alguno. Si el pedido trae un envío conocido, también está como consulta de
 * soporte del cliente; si no, hay que contactar a la persona por el medio que
 * dejó. La devolución se registra en el detalle del envío.
 */
export default function ArrepentimientosPendientes({ navigation, version = 0 }: { navigation: Navegacion; version?: number }) {
  const tema = useTema();
  const [pedidos, setPedidos] = useState<PedidoArrepentimiento[]>([]);
  const [atendiendo, setAtendiendo] = useState<string | null>(null);

  const cargar = useCallback(() => {
    void listarArrepentimientos().then((lista) => {
      if (lista) setPedidos(lista.filter((p) => !p.atendidoEn));
    });
  }, []);

  useEffect(() => {
    cargar();
    return navigation.addListener("focus", cargar);
  }, [cargar, navigation, version]);

  if (pedidos.length === 0) return null;

  const atender = async (codigo: string) => {
    setAtendiendo(codigo);
    if (await marcarArrepentimientoAtendido(codigo)) setPedidos((ps) => ps.filter((p) => p.codigo !== codigo));
    setAtendiendo(null);
  };

  return (
    <PanelAdmin style={{ borderColor: "rgba(255,222,0,0.45)", gap: 10 }}>
      <TextoAdmin tipo="heading">
        {pedidos.length === 1 ? "1 pedido de arrepentimiento" : `${pedidos.length} pedidos de arrepentimiento`}
      </TextoAdmin>
      <TextoAdmin tipo="muted">
        Contactá a la persona, cancelá el envío y devolvé el importe por el mismo medio de pago, sin costo. Después marcalo como atendido.
      </TextoAdmin>
      {pedidos.map((p) => (
        <View
          key={p.codigo}
          style={tema.estilo({ padding: 12, borderRadius: 12, backgroundColor: D.profundo, gap: 6 })}
        >
          <View style={tema.estilo({ flexDirection: "row", justifyContent: "space-between", gap: 8, flexWrap: "wrap" })}>
            <TextoAdmin style={{ fontFamily: D.medio }}>{p.codigo}</TextoAdmin>
            <TextoAdmin tipo="muted">{fecha(p.creadoEn)}</TextoAdmin>
          </View>
          <TextoAdmin>
            {p.nombre} · {p.contacto}
          </TextoAdmin>
          <TextoAdmin tipo="muted">{descripcion(p)}</TextoAdmin>
          <View style={tema.estilo({ flexDirection: "row", gap: 8, flexWrap: "wrap" })}>
            {p.codigoEnvio && p.envioEncontrado ? (
              <Boton
                texto="Ver el envío"
                secundario
                onPress={() => navigation.navigate("DetalleEnvio", { codigo: p.codigoEnvio })}
              />
            ) : null}
            <Boton
              texto="Marcar atendido"
              ocupado={atendiendo === p.codigo}
              onPress={() => void atender(p.codigo)}
            />
          </View>
        </View>
      ))}
    </PanelAdmin>
  );
}
