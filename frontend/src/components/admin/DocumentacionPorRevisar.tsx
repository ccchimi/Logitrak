import React, { useRef, useState } from "react";
import { Image, Text, TextInput, View } from "react-native";
import PanelPendientes, { usePendientes } from "./PanelPendientes";
import { TextoAdmin } from "./ElementosAdmin";
import Boton from "../Boton";
import { useTema } from "../../hooks/useTema";
import { DISENO as D, RADIOS } from "../../theme/diseno";
import { CONDICIONES_ARCA, fechaLegible } from "../../helpers/documentacionChofer";
import {
  type DocumentoChofer,
  type DocumentoPorRevisar,
  documentosPorRevisar,
  fichaDocumental,
  revisarDocumento,
} from "../../services/documentacionService";

type Navegacion = { addListener: (evento: "focus" | "blur", accion: () => void) => () => void };

const clave = (p: DocumentoPorRevisar) => `${p.chofer.codigo}:${p.documento.tipo}`;

async function consultar() {
  const r = await documentosPorRevisar();
  return r.exito ? r.pendientes : null;
}

/** Los datos cargados de un documento, en una línea. */
export function datosDelDocumento(d: DocumentoChofer): string {
  const x = d.detalle as Record<string, string | number | boolean | undefined>;
  const partes: string[] = [];
  if (x.categoria) partes.push(`Categoría ${x.categoria}`);
  if (x.patente) partes.push(`${x.patente} · ${x.marcaModelo} ${x.anio}`);
  if (x.aseguradora) partes.push(`${x.aseguradora} · póliza ${x.poliza}`);
  if (x.condicion) partes.push(CONDICIONES_ARCA.find((c) => c.id === x.condicion)?.nombre ?? String(x.condicion));
  if (x.exenta) partes.push("Declara que el vehículo todavía no tiene que hacer la VTV");
  if (d.emitidoEn) partes.push(`Emitido el ${fechaLegible(d.emitidoEn)}`);
  if (d.venceEn) partes.push(`Vence el ${fechaLegible(d.venceEn)}`);
  return partes.join(" · ");
}

/** Bandeja del equipo: documentos de choferes cargados o renovados, para aprobar o rechazar. */
export default function DocumentacionPorRevisar({ navigation, version = 0 }: { navigation: Navegacion; version?: number }) {
  const tema = useTema();
  const { datos, panel, confirmar } = usePendientes(navigation, version, consultar);
  const lista = datos ?? [];
  const [abierto, setAbierto] = useState<string | null>(null);
  const [foto, setFoto] = useState<{ clave: string; url: string | null } | null>(null);
  const [rechazando, setRechazando] = useState<string | null>(null);
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const bloqueo = useRef(false);

  const verFoto = async (p: DocumentoPorRevisar) => {
    setError("");
    const r = await fichaDocumental(p.chofer.codigo).catch(() => null);
    if (!r?.exito) {
      setError("No pudimos abrir la foto. Probá de nuevo.");
      return;
    }
    setFoto({ clave: clave(p), url: r.documentos.find((d) => d.tipo === p.documento.tipo)?.fotoUrl ?? null });
  };

  const revisar = async (p: DocumentoPorRevisar, aprobado: boolean) => {
    if (bloqueo.current) return;
    bloqueo.current = true;
    setGuardando(true);
    setError("");
    const r = await revisarDocumento(p.chofer.codigo, p.documento.tipo, aprobado ? { aprobado } : { aprobado, motivo: motivo.trim() })
      .catch(() => ({ exito: false as const, error: "No pudimos guardar la revisión. Revisá tu conexión." }));
    bloqueo.current = false;
    setGuardando(false);
    if (!r.exito) {
      setError(r.error);
      return;
    }
    setRechazando(null);
    setMotivo("");
    setAbierto(null);
    confirmar((anterior) => anterior.filter((x) => clave(x) !== clave(p)), r.mensaje);
  };

  return (
    <PanelPendientes {...panel} titulo="Documentación de choferes" cantidad={lista.length} icono="ticket">
      <TextoAdmin tipo="muted">
        Licencias, cédulas, seguros, VTV, antecedentes y constancias de ARCA cargados o renovados. Revisá que la foto
        coincida con los datos y que el documento esté vigente. Rechazar uno deja al chofer sin envíos hasta que lo cargue de nuevo.
      </TextoAdmin>
      {lista.map((p) => {
        const k = clave(p);
        return (
          <View key={k} style={tema.estilo({ padding: 12, borderRadius: RADIOS.tarjeta, backgroundColor: D.profundo, gap: 8 })}>
            <TextoAdmin style={{ fontFamily: D.medio }}>
              {p.documento.nombre} · {p.chofer.nombreCompleto} ({p.chofer.codigo})
            </TextoAdmin>
            <TextoAdmin tipo="muted">
              {[p.chofer.vehiculo, datosDelDocumento(p.documento)].filter(Boolean).join(" · ")}
            </TextoAdmin>
            {abierto === k ? (
              <View style={tema.estilo({ gap: 8 })}>
                {foto?.clave === k && (foto.url ? (
                  <Image source={{ uri: foto.url }} accessibilityLabel={`Foto: ${p.documento.nombre}`} resizeMode="contain"
                    style={{ width: "100%", maxWidth: 520, aspectRatio: 1.5, backgroundColor: "#000" }} />
                ) : (
                  <TextoAdmin tipo="muted">{p.documento.tieneFoto ? "La foto no está disponible en este entorno." : "Sin foto: el chofer declaró la excepción."}</TextoAdmin>
                ))}
                {foto?.clave !== k && <Boton secundario texto="Ver foto" onPress={() => void verFoto(p)} />}
                {rechazando === k && (
                  <TextInput
                    accessibilityLabel="Motivo del rechazo, se le muestra al chofer"
                    placeholder="Motivo (por ejemplo: la foto no se lee)"
                    placeholderTextColor={tema.color("#9DA8A1")}
                    editable={!guardando}
                    value={motivo}
                    onChangeText={setMotivo}
                    maxLength={300}
                    style={tema.estilo({
                      minHeight: 48, borderRadius: RADIOS.input, borderWidth: 1, borderColor: "#57645B",
                      color: "#FFF", paddingHorizontal: 12, fontFamily: D.cuerpo, fontSize: 16,
                    })}
                  />
                )}
                {!!error && (
                  <Text accessibilityRole="alert" style={tema.estilo({ color: "#FF9E9E", fontFamily: D.medio, fontSize: 13 })}>{error}</Text>
                )}
                <View style={tema.estilo({ flexDirection: "row", gap: 8, flexWrap: "wrap" })}>
                  {rechazando === k ? (
                    <>
                      <Boton texto="Confirmar rechazo" ocupado={guardando} disabled={motivo.trim().length < 5} onPress={() => void revisar(p, false)} />
                      <Boton secundario texto="Cancelar" disabled={guardando} onPress={() => setRechazando(null)} />
                    </>
                  ) : (
                    <>
                      <Boton texto="Aprobar" icono="check" ocupado={guardando} onPress={() => void revisar(p, true)} />
                      <Boton secundario texto="Rechazar" disabled={guardando} onPress={() => { setRechazando(k); setMotivo(""); setError(""); }} />
                    </>
                  )}
                </View>
              </View>
            ) : (
              <Boton secundario texto="Revisar" onPress={() => { setAbierto(k); setFoto(null); setRechazando(null); setError(""); }} />
            )}
          </View>
        );
      })}
    </PanelPendientes>
  );
}
