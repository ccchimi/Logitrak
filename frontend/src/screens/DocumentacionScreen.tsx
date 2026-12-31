import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Keyboard, ScrollView, Text, View } from "react-native";
import Boton from "../components/Boton";
import Icono from "../components/Icono";
import ListaDocumentos, { type Borradores } from "../components/documentacion/ListaDocumentos";
import { s } from "../components/cobros/estilos";
import { useTema } from "../hooks/useTema";
import {
  type BorradorDocumento,
  DOCUMENTOS,
  cuerpoDelDocumento,
  errorDelDocumento,
  fechaLegible,
  type TipoDocumento,
} from "../helpers/documentacionChofer";
import {
  type DocumentoChofer,
  type EstadoDocumentacion,
  miDocumentacion,
  subirDocumento,
  type VehiculoDeclarado,
} from "../services/documentacionService";

type Ficha = { vehiculo: VehiculoDeclarado; documentos: DocumentoChofer[]; estado: EstadoDocumentacion };

const VERDE = "#8FE2B4";
const ROJO = "#FF9E9E";
const AMARILLO = "#FFDE00";

/** Texto de estado de un documento ya cargado (o que falta). */
export function estadoDelDocumento(doc: DocumentoChofer | undefined, estado: EstadoDocumentacion) {
  if (!doc) return { texto: "Falta cargar", color: ROJO, listo: false };
  const vence = doc.venceEn ? ` · vence el ${fechaLegible(doc.venceEn)}` : "";
  if (estado.vencidos.includes(doc.tipo)) return { texto: `Vencido el ${fechaLegible(doc.venceEn)}: cargá el nuevo`, color: ROJO, listo: false };
  if (doc.estado === "rechazado") return { texto: `Rechazado: ${doc.motivoRechazo ?? "cargalo de nuevo"}`, color: ROJO, listo: false };
  if (estado.porVencer.includes(doc.tipo)) return { texto: `Por vencer${vence}`, color: AMARILLO, listo: true };
  if (doc.estado === "pendiente") return { texto: `En revisión${vence}`, color: AMARILLO, listo: true };
  return { texto: `Aprobado${vence}`, color: VERDE, listo: true };
}

/** Lo que ya se conoce de un documento, para no tipearlo de nuevo al renovarlo (sin fechas ni foto). */
function borradorInicial(doc: DocumentoChofer | undefined, vehiculo: VehiculoDeclarado): BorradorDocumento {
  const d = (doc?.detalle ?? {}) as Record<string, string | number | boolean | undefined>;
  switch (doc?.tipo) {
    case "licencia": return { categoria: (d.categoria as BorradorDocumento["categoria"]) ?? "" };
    case "seguro": return { aseguradora: String(d.aseguradora ?? ""), poliza: String(d.poliza ?? "") };
    case "arca": return { condicion: (d.condicion as BorradorDocumento["condicion"]) ?? "" };
    case "cedula": return {
      patente: vehiculo.patente ?? "", marcaModelo: vehiculo.marcaModelo ?? "", anio: vehiculo.anio ? String(vehiculo.anio) : "",
    };
    default: return {};
  }
}

function textoDelEstado(estado: EstadoDocumentacion): string {
  if (estado.bloqueo) return estado.bloqueo;
  if (estado.completa) return "Tu documentación está completa. Te avisamos 30 y 7 días antes de que venza cada documento.";
  const n = estado.faltantes.length;
  return `Te falta cargar ${n} documento${n === 1 ? "" : "s"}. Completalo cuanto antes.`;
}

/** El vehículo declarado, actualizado con los datos de una cédula recién cargada. */
function vehiculoActualizado(vehiculo: VehiculoDeclarado, documento: DocumentoChofer): VehiculoDeclarado {
  if (documento.tipo !== "cedula") return vehiculo;
  const d = documento.detalle;
  return { ...vehiculo, patente: String(d.patente ?? ""), marcaModelo: String(d.marcaModelo ?? ""), anio: Number(d.anio) || null };
}

function PanelEstado({ ficha }: { ficha: Ficha }) {
  const tema = useTema();
  const { estado, vehiculo } = ficha;
  const proximos = ficha.documentos
    .filter(doc => doc.venceEn && estado.porVencer.includes(doc.tipo))
    .sort((a, b) => String(a.venceEn).localeCompare(String(b.venceEn)));
  const color = estado.puedeTrabajar ? VERDE : ROJO;
  return (
    <View style={tema.estilo([s.panel, { borderColor: color }])}>
      <View style={s.fila}>
        <Icono nombre={estado.puedeTrabajar ? "check" : "lock"} color={tema.color(color)} />
        <Text accessibilityRole="header" style={tema.estilo(s.seccion)}>
          {estado.puedeTrabajar ? "Podés recibir envíos" : "Por ahora no recibís envíos"}
        </Text>
      </View>
      <Text style={tema.estilo(s.texto)}>{textoDelEstado(estado)}</Text>
      {proximos.length > 0 && (
        <View>
          <Text accessibilityRole="header" style={tema.estilo(s.seccion)}>Próximos vencimientos</Text>
          {proximos.map(doc => (
            <Text key={doc.tipo} style={tema.estilo(s.texto)}>
              {fechaLegible(doc.venceEn)} · {DOCUMENTOS[doc.tipo].nombre}
            </Text>
          ))}
        </View>
      )}
      {vehiculo.patente && (
        <Text style={tema.estilo(s.texto)}>
          Vehículo: {vehiculo.marcaModelo} {vehiculo.anio} · {vehiculo.patente}
        </Text>
      )}
    </View>
  );
}

export default function DocumentacionScreen() {
  const tema = useTema();
  const { colores, estilo } = tema;
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [fallo, setFallo] = useState("");
  const [intento, setIntento] = useState(0);
  const [abierto, setAbierto] = useState<TipoDocumento | null>(null);
  const [borradores, setBorradores] = useState<Borradores>({});
  const [errores, setErrores] = useState<Partial<Record<TipoDocumento, string | null>>>({});
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState("");
  const enviando = useRef(false);

  useEffect(() => {
    let activo = true;
    miDocumentacion()
      .then((r) => {
        if (!activo) return;
        if (r.exito) setFicha({ vehiculo: r.vehiculo, documentos: r.documentos, estado: r.estado });
        else setFallo(r.error);
      })
      .catch(() => { if (activo) setFallo("No pudimos cargar tu documentación. Revisá tu conexión."); });
    return () => { activo = false; };
  }, [intento]);

  const recargar = useCallback(() => { setFallo(""); setIntento((n) => n + 1); }, []);

  const abrir = (tipo: TipoDocumento | null) => {
    setAviso("");
    setAbierto(tipo);
    if (tipo && ficha && !borradores[tipo]) {
      const doc = ficha.documentos.find((d) => d.tipo === tipo);
      setBorradores((b) => ({ ...b, [tipo]: borradorInicial(doc, ficha.vehiculo) }));
    }
  };

  const guardar = async (tipo: TipoDocumento) => {
    if (enviando.current || !ficha) return;
    const borrador = borradores[tipo] ?? {};
    const anio = tipo === "vtv" ? ficha.vehiculo.anio : null;
    const problema = errorDelDocumento(tipo, borrador, { vehiculoId: ficha.vehiculo.id, anioVehiculo: anio });
    if (problema) {
      setErrores((e) => ({ ...e, [tipo]: problema }));
      return;
    }
    Keyboard.dismiss();
    enviando.current = true;
    setGuardando(true);
    try {
      const r = await subirDocumento(tipo, cuerpoDelDocumento(tipo, borrador));
      if (!r.exito) {
        setErrores((e) => ({ ...e, [tipo]: r.error }));
        return;
      }
      const documentos = [...ficha.documentos.filter((d) => d.tipo !== tipo), r.documento];
      setFicha({ vehiculo: vehiculoActualizado(ficha.vehiculo, r.documento), documentos, estado: r.estado });
      setBorradores((b) => ({ ...b, [tipo]: undefined }));
      setAbierto(null);
      setAviso(r.mensaje);
    } catch {
      setErrores((e) => ({ ...e, [tipo]: "No pudimos guardar el documento. Revisá tu conexión y volvé a intentar." }));
    } finally {
      enviando.current = false;
      setGuardando(false);
    }
  };

  let contenido: React.ReactNode;
  if (!ficha) {
    contenido = fallo ? (
      <View style={s.grupo}>
        <Text accessibilityRole="alert" style={[s.texto, { color: colores.error }]}>{fallo}</Text>
        <Boton secundario texto="Reintentar" onPress={recargar} />
      </View>
    ) : (
      <View style={s.fila}>
        <ActivityIndicator color={colores.acento} />
        <Text accessibilityLiveRegion="polite" style={estilo(s.texto)}>Cargando tu documentación…</Text>
      </View>
    );
  } else {
    const { estado } = ficha;
    const porTipo = new Map(ficha.documentos.map((d) => [d.tipo, d]));
    contenido = (
      <>
        <PanelEstado ficha={ficha} />
        {!!aviso && <Text accessibilityLiveRegion="polite" style={[s.texto, { color: VERDE }]}>{aviso}</Text>}
        <ListaDocumentos
          borradores={borradores}
          abierto={abierto}
          vehiculoId={ficha.vehiculo.id}
          anioVehiculo={ficha.vehiculo.anio}
          errores={errores}
          deshabilitado={guardando}
          estado={(tipo) => estadoDelDocumento(porTipo.get(tipo), estado)}
          onAbrir={abrir}
          onCambiar={(tipo, cambios) => {
            setBorradores((b) => ({ ...b, [tipo]: { ...b[tipo], ...cambios } }));
            setErrores((e) => ({ ...e, [tipo]: null }));
          }}
          pie={(tipo) => (
            <Boton
              texto={porTipo.has(tipo) ? "Cargar el nuevo documento" : "Guardar documento"}
              icono="send"
              ocupado={guardando}
              onPress={() => void guardar(tipo)}
            />
          )}
        />
        <Text style={estilo(s.texto)}>
          El equipo de Logitrak revisa cada documento. Las fotos se guardan en un almacenamiento privado y solo las ve
          el equipo de administración.
        </Text>
      </>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: colores.fondo }} contentContainerStyle={s.pagina} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <View style={[s.contenido, { maxWidth: 760 }]}>
        <View style={s.fila}>
          <Icono nombre="ticket" color={colores.acento} size={28} />
          <Text accessibilityRole="header" style={estilo(s.titulo)}>Mi documentación</Text>
        </View>
        {contenido}
      </View>
    </ScrollView>
  );
}
