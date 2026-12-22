import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import Icono from "../Icono";
import { useTema } from "../../hooks/useTema";
import { DISENO as D, RADIOS } from "../../theme/diseno";
import { DOCUMENTOS } from "../../helpers/documentacionChofer";
import { type EstadoDocumentacion, miDocumentacion } from "../../services/documentacionService";

/** Resumen del estado de la documentación en la consola del chofer, con acceso a Mi documentación. */
export function resumenDocumentacion(e: EstadoDocumentacion): { texto: string; color: string; urgente: boolean } {
  if (e.bloqueo) return { texto: e.bloqueo, color: "#FF9E9E", urgente: true };
  if (e.rechazados.length) return { texto: "El equipo rechazó un documento: cargalo de nuevo.", color: "#FF9E9E", urgente: true };
  if (e.porVencer.length) {
    return { texto: `Por vencer: ${e.porVencer.map((t) => DOCUMENTOS[t].nombre).join(", ")}. Renovalo para no dejar de recibir envíos.`, color: D.amarillo, urgente: true };
  }
  if (e.faltantes.length) return { texto: `Te falta cargar ${e.faltantes.length} documento${e.faltantes.length === 1 ? "" : "s"}.`, color: D.amarillo, urgente: true };
  return { texto: "Licencia, seguro, VTV y demás documentos en regla.", color: "#8FE2B4", urgente: false };
}

export default function AvisoDocumentacion({ onAbrir }: { onAbrir: () => void }) {
  const tema = useTema();
  const visible = useIsFocused();
  const [estado, setEstado] = useState<EstadoDocumentacion | null>(null);

  useEffect(() => {
    if (!visible) return;
    let activo = true;
    miDocumentacion()
      .then((r) => { if (activo && r?.exito) setEstado(r.estado); })
      .catch(() => {});
    return () => { activo = false; };
  }, [visible]);

  if (!estado) return null;
  const r = resumenDocumentacion(estado);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Mi documentación. ${r.texto}`}
      onPress={onAbrir}
      style={tema.estilo({
        flexDirection: "row", alignItems: "center", gap: 12, padding: 14, minHeight: 56, marginBottom: 16,
        borderWidth: 1, borderColor: r.urgente ? r.color : D.borde, borderRadius: RADIOS.tarjeta, backgroundColor: D.superficie,
      })}
    >
      <Icono nombre="ticket" size={22} color={tema.color(r.color)} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={tema.estilo({ color: D.texto, fontFamily: D.titulo, fontSize: 15 })}>Mi documentación</Text>
        <Text style={tema.estilo({ color: r.urgente ? r.color : D.secundario, fontFamily: D.cuerpo, fontSize: 13, lineHeight: 19 })}>{r.texto}</Text>
      </View>
      <Icono nombre="chevron" size={22} color={tema.color(D.secundario)} />
    </Pressable>
  );
}
