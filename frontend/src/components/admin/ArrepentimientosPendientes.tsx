import React, { useState, useRef } from "react";
import PanelPendientes, { usePendientes } from "./PanelPendientes";
import { View } from "react-native";
import { useTema } from "../../hooks/useTema";
import { DISENO as D, RADIOS } from "../../theme/diseno";
import Boton from "../Boton";
import { TextoAdmin } from "./ElementosAdmin";
import {
  listarArrepentimientos,
  marcarArrepentimientoAtendido,
  type PedidoArrepentimiento,
} from "../../services/legalService";

type Navegacion = {
  navigate: (ruta: string, params?: object) => void;
  addListener: (evento: "focus" | "blur", accion: () => void) => () => void;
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

export default function ArrepentimientosPendientes({ navigation, version = 0 }: { navigation: Navegacion; version?: number }) {
  const tema = useTema();
  const { datos, panel, confirmar } = usePendientes(navigation, version, listarArrepentimientos);
  const pedidos = datos?.filter((p) => !p.atendidoEn) ?? [];
  const [atendiendo, setAtendiendo] = useState<string | null>(null);
  const [error, setError] = useState("");
  const bloqueo = useRef(false);
  const atender = async (codigo: string) => {
    if (bloqueo.current) return;
    bloqueo.current = true;
    setError("");
    setAtendiendo(codigo);
    if (await marcarArrepentimientoAtendido(codigo).catch(() => false)) {
      confirmar((ps) => ps.filter((p) => p.codigo !== codigo), "Solicitud atendida.");
    } else setError(codigo);
    bloqueo.current = false;
    setAtendiendo(null);
  };

  return (
    <PanelPendientes {...panel} titulo="Solicitudes de arrepentimiento" cantidad={pedidos.length} icono="ticket"
    >
      <TextoAdmin tipo="muted">
        Contactá a la persona, cancelá el envío y devolvé el importe por el mismo medio de pago, sin costo. Después marcalo como atendido.
      </TextoAdmin>
      {pedidos.map((p) => (
        <View
          key={p.codigo}
          style={tema.estilo({ padding: 12, borderRadius: RADIOS.tarjeta, backgroundColor: D.profundo, gap: 6 })}
        >
          <View style={tema.estilo({ flexDirection: "row", justifyContent: "space-between", gap: 8, flexWrap: "wrap" })}>
            <TextoAdmin style={{ fontFamily: D.medio }}>{p.codigo}</TextoAdmin>
            <TextoAdmin tipo="muted">{fecha(p.creadoEn)}</TextoAdmin>
          </View>
          <TextoAdmin>
            {p.nombre} · {p.contacto}
          </TextoAdmin>
          <TextoAdmin tipo="muted">{descripcion(p)}</TextoAdmin>
          {error === p.codigo && <TextoAdmin style={{ color: tema.colores.error }}>No se pudo marcar como atendido. Volvé a intentar.</TextoAdmin>}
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
              disabled={!!atendiendo}
              ocupado={atendiendo === p.codigo}
              onPress={() => void atender(p.codigo)}
            />
          </View>
        </View>
      ))}
    </PanelPendientes>
  );
}
