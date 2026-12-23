import { useTema } from "../hooks/useTema";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { importeExacto } from "../helpers/formato";
import ProximoPaso from "../components/envio/ProximoPaso";
import { estadoVisible } from "../services/viajesService";
import Confirmacion from "../components/Confirmacion";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  cancelarEnvio,
  cancelarEnvioPorEquipo,
  obtenerComprobante,
  obtenerEnvio,
  reembolsarEnvio,
  valorarEnvio,
  type DetalleEnvio,
  type PagoDeEnvio,
} from "../services/enviosService";
import { obtenerUsuarioSesion } from "../services/authService";
import { guardarPdf } from "../services/descargas";
import { registrarDevolucionManual } from "../services/pagosService";
import { ToastStack, useToasts } from "../components/Toasts";
import { puede } from "../services/permisos";
import TarjetaValoracion from "../components/envio/TarjetaValoracion";
import TarjetaPago from "../components/envio/TarjetaPago";
import { Badge, Tarjeta } from "../components/envio/Piezas";
import {
  HistorialEnvio,
  TarjetaCarga,
  TarjetaChat,
  TarjetaChofer,
  TarjetaComprobanteEntrega,
  TarjetaPin,
  TarjetaRecorrido,
} from "../components/envio/DatosDelEnvio";
import type { Puntaje } from "../helpers/valoraciones";
import { accionesDelEnvio, cancelablePorElEquipo, NOMBRE_ESTADO_PAGO } from "../helpers/detalleEnvio";
import { COLORS, ESTADO_ENVIO_COLOR, ESTADO_PAGO_COLOR, styles } from "../styles/DetalleEnvioStyles";

export default function DetalleEnvioScreen({ navigation, route }: any) {
  const tema = useTema();
  const escritorio = useWindowDimensions().width >= 900;
  const codigo: string = route?.params?.codigo;
  const { toasts, mostrar, cerrar } = useToasts();

  const [datos, setDatos] = useState<DetalleEnvio | null>(null);
  const [cargando, setCargando] = useState(true);
  const [confirmacion, setConfirmacion] = useState<"devolver" | "cancelar" | "cancelarEquipo" | null>(null);
  const [motivoCancelacion, setMotivoCancelacion] = useState("");
  const [procesando, setProcesando] = useState(false);
  const [valorando, setValorando] = useState(false);
  const [descargando, setDescargando] = useState(false);
  const [devolucionManual, setDevolucionManual] = useState<PagoDeEnvio | null>(null);
  const [referenciaDevolucion, setReferenciaDevolucion] = useState("");
  const puedeGestionarPagos = puede("pagos.gestionar");

  const esAdmin = puede("envios.ver_todos");
  const puedeReembolsar = puede("envios.reembolsar");
  const puedeCancelarComoEquipo = puede("envios.archivar");

  const consulta = useRef(0);
  const cargar = useCallback(async () => {
    const id = ++consulta.current;
    const d = await obtenerEnvio(codigo).catch(() => null);
    if (id !== consulta.current) return;
    setDatos(d);
    setCargando(false);
  }, [codigo]);

  useEffect(() => {
    void cargar();
    // Al volver del chat se actualizan los mensajes sin leer.
    return navigation.addListener("focus", () => void cargar());
  }, [cargar, navigation]);

  const confirmarDevolucionManual = async () => {
    if (!devolucionManual || procesando) return;
    setProcesando(true);
    const r = await registrarDevolucionManual(devolucionManual.codigo, referenciaDevolucion);
    setProcesando(false);
    setDevolucionManual(null);
    setReferenciaDevolucion("");
    mostrar(
      r.exito ? "exito" : "error",
      r.exito ? "Devolución registrada" : "No se pudo registrar",
      r.exito ? "El pago figura como devuelto y le avisamos al cliente." : r.error,
    );
    if (r.exito) void cargar();
  };

  const descargaActiva = useRef(false);
  const descargarComprobante = async () => {
    if (descargaActiva.current) return;
    descargaActiva.current = true;
    setDescargando(true);
    try {
      const r = await obtenerComprobante(codigo);
      if (!r.exito) {
        mostrar("error", "No se pudo generar el comprobante", r.error);
        return;
      }
      const guardado = await guardarPdf(r.archivo, r.pdfBase64);
      if (guardado.exito) mostrar("exito", "Comprobante listo", guardado.mensaje);
      else if (!guardado.cancelado) mostrar("error", "No se pudo guardar", guardado.error);
    } catch {
      mostrar("error", "No se pudo descargar el PDF", "Volvé a intentarlo en unos segundos.");
    } finally {
      descargaActiva.current = false;
      setDescargando(false);
    }
  };

  const confirmarDevolucion = async () => {
    if (procesando) return;
    setProcesando(true);
    const r = await reembolsarEnvio(codigo);
    setProcesando(false);
    mostrar(
      r.exito ? "exito" : "error",
      r.exito ? "Devolución emitida" : "No se pudo devolver",
      r.mensaje,
    );
    void cargar();
  };

  const confirmarCancelacion = async () => {
    if (procesando) return;
    setProcesando(true);
    const r = await cancelarEnvio(codigo);
    setProcesando(false);
    mostrar(r.exito ? "exito" : "error", r.exito ? "Envío cancelado" : "No se pudo cancelar", r.mensaje);
    void cargar();
  };

  const confirmarCancelacionEquipo = async () => {
    if (procesando) return;
    setProcesando(true);
    const r = await cancelarEnvioPorEquipo(codigo, motivoCancelacion.trim());
    setProcesando(false);
    mostrar(r.exito ? "exito" : "error", r.exito ? "Envío cancelado" : "No se pudo cancelar", r.mensaje);
    if (r.exito) {
      setConfirmacion(null);
      setMotivoCancelacion("");
    }
    void cargar();
  };

  const enviarValoracion = async (puntaje: Puntaje, comentario?: string) => {
    if (valorando) return;
    setValorando(true);
    const r = await valorarEnvio(codigo, puntaje, comentario);
    setValorando(false);
    if (r.exito) {
      mostrar("exito", "¡Gracias por calificar!", "Tu opinión ya le llegó al chofer.");
      setDatos((d) => (d ? { ...d, valoracion: r.valoracion } : d));
    } else {
      mostrar("error", "No se pudo calificar", r.error);
    }
    void cargar();
  };

  if (cargando) {
    return (
      <SafeAreaView style={tema.estilo(styles.safeArea)}>
        <View style={tema.estilo(styles.centrado)}>
          <ActivityIndicator color={tema.color(COLORS.accent)} />
        </View>
      </SafeAreaView>
    );
  }

  if (!datos) {
    return (
      <SafeAreaView style={tema.estilo(styles.safeArea)}>
        <View style={tema.estilo(styles.centrado)}>
          <Text style={tema.estilo(styles.vacio)}>
            No pudimos cargar este envío. Puede que no exista o que no tengas
            acceso.
          </Text>
          <TouchableOpacity accessibilityRole="button" style={tema.estilo([styles.boton, styles.botonPrimario, { flexGrow: 0, marginTop: 18 }])}
            onPress={() => { setCargando(true); void cargar(); }}>
            <Text style={tema.estilo(styles.botonPrimarioTexto)}>Reintentar</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button"
            style={tema.estilo([styles.boton, styles.botonNeutro, { marginTop: 18, flexGrow: 0 }])}
            onPress={() => navigation.goBack()}
          >
            <Text style={tema.estilo(styles.botonNeutroTexto)}>Volver</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const { envio, eventos, pagos, entrega, valoracion = null, reputacionChofer = null, chat = null } = datos;
  const { esCliente, puedeCalificar, puedeCancelar } = accionesDelEnvio(envio, obtenerUsuarioSesion()?.id);
  const cancelablePorEquipo = cancelablePorElEquipo(envio);
  const eventosVisibles = esAdmin
    ? eventos.filter((ev) => ev.titulo !== "Envío archivado por un administrador")
    : eventos;
  const pagoAprobado = pagos.find((p) => p.estado === "aprobado") ?? null;
  const estado = estadoVisible(envio, pagos);
  const estaPago = envio.estadoPago === "pagado";

  return (
    <SafeAreaView style={tema.estilo(styles.safeArea)}>
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <View style={tema.estilo(styles.contenido)}>
          <View style={tema.estilo(styles.header)}>
            {/* En el teléfono la flecha para volver ya está en el encabezado. */}
            {escritorio ? (
              <TouchableOpacity
                style={tema.estilo(styles.volver)}
                onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate("Home", undefined, { pop: true }))}
                accessibilityRole="button"
                accessibilityLabel="Volver"
              >
                <Text style={tema.estilo(styles.volverTexto)}>‹</Text>
              </TouchableOpacity>
            ) : null}
            <View style={tema.estilo(styles.headerTextos)}>
              <Text style={tema.estilo(styles.kicker)}>Detalle del envío</Text>
              <Text style={tema.estilo(styles.codigo)}>{envio.codigo}</Text>
            </View>
          </View>

          <View style={tema.estilo(styles.badgesFila)}>
            <Badge
              color={tema.color(ESTADO_ENVIO_COLOR[envio.estado] ?? COLORS.muted)}
              texto={estado}
            />
            {envio.estado !== "pendiente" || estaPago ? (
              <Badge
                color={tema.color(ESTADO_PAGO_COLOR[envio.estadoPago] ?? COLORS.muted)}
                texto={NOMBRE_ESTADO_PAGO[envio.estadoPago] ?? envio.estadoPago}
              />
            ) : null}
            {!esAdmin && envio.archivadoEn ? (
              <Badge color={tema.color(COLORS.muted)} texto="Archivado" />
            ) : null}
          </View>

          <ProximoPaso datos={datos} usuarioId={obtenerUsuarioSesion()?.id} navigation={navigation}
            faltaValorar={puedeCalificar && !valoracion} />
          <View style={escritorio ? { flexDirection: "row", gap: 20 } : undefined}>
            <View style={escritorio ? { flex: 1.1, minWidth: 0 } : undefined}>
              {entrega ? <TarjetaPin entrega={entrega} onSoporte={() => navigation.navigate("Soporte")} /> : null}
              <TarjetaRecorrido envio={envio} esEquipo={esAdmin} />
              <TarjetaChofer envio={envio} reputacion={reputacionChofer} />
              {chat ? (
                <TarjetaChat
                  chat={chat}
                  esCliente={esCliente}
                  esEquipo={esAdmin}
                  onAbrir={() => navigation.navigate("ChatEnvio", { codigo: envio.codigo })}
                />
              ) : null}
              <TarjetaCarga envio={envio} />
              {entrega ? <TarjetaComprobanteEntrega entrega={entrega} /> : null}

              <TarjetaValoracion
                valoracion={valoracion}
                puedeCalificar={puedeCalificar}
                esCliente={esCliente}
                ocupado={valorando}
                onEnviar={(p, c) => void enviarValoracion(p, c)}
              />
            </View>
            <View style={escritorio ? { flex: 1, minWidth: 0 } : undefined}>
              <Tarjeta titulo={pagos.length === 1 ? "Detalle del pago" : `Pagos (${pagos.length})`}>
                {pagos.length === 0 ? (
                  <Text style={tema.estilo(styles.vacio)}>
                    Este envío todavía no registra pagos.
                  </Text>
                ) : (
                  pagos.map((p) => (
                    <TarjetaPago
                      key={p.codigo}
                      pago={p}
                      onRegistrarDevolucion={puedeGestionarPagos ? () => setDevolucionManual(p) : undefined}
                    />
                  ))
                )}
                {(esCliente || esAdmin) && pagos.some((p) => p.estado === "aprobado" || p.estado === "reembolsado") && (
                  <TouchableOpacity
                    style={tema.estilo([styles.boton, styles.botonNeutro, { marginTop: 14 }, descargando && styles.botonDeshabilitado])}
                    onPress={() => void descargarComprobante()}
                    accessibilityState={{ busy: descargando, disabled: descargando }}
                    disabled={descargando}
                    accessibilityRole="button"
                    accessibilityLabel={`Descargar el comprobante del envío ${envio.codigo} en PDF`}
                  >
                    {descargando ? (
                      <ActivityIndicator color={tema.color(COLORS.accent)} />
                    ) : (
                      <Text style={tema.estilo(styles.botonNeutroTexto)}>Descargar comprobante de pago (PDF)</Text>
                    )}
                  </TouchableOpacity>
                )}
              </Tarjeta>

              <HistorialEnvio eventos={eventosVisibles} />

            </View>
          </View>
          {puedeCancelar && (
            <View style={tema.estilo(styles.tarjeta)}>
              <Text style={tema.estilo(styles.tarjetaTitulo)}>¿Cambiaste de planes?</Text>
              <Text style={tema.estilo([styles.vacio, { marginBottom: 12 }])}>
                {estaPago
                  ? "Podés cancelar el envío mientras ningún chofer lo haya tomado. Te devolvemos el importe al medio de pago original."
                  : "Podés cancelar el envío mientras ningún chofer lo haya tomado. Como todavía no lo pagaste, no se te cobra nada."}
              </Text>
              <TouchableOpacity
                style={tema.estilo([styles.boton, styles.botonPeligro, procesando && styles.botonDeshabilitado])}
                disabled={procesando}
                onPress={() => setConfirmacion("cancelar")}
                accessibilityRole="button"
              >
                <Text style={tema.estilo(styles.botonPeligroTexto)}>Cancelar envío</Text>
              </TouchableOpacity>
            </View>
          )}

          {(puedeReembolsar || puedeCancelarComoEquipo) && (
            <View style={tema.estilo([styles.tarjeta, styles.zonaAdmin])}>
              <Text style={tema.estilo(styles.tarjetaTitulo)}>
                Acciones de administrador
              </Text>
              {puedeCancelarComoEquipo && cancelablePorEquipo && (
                <Text style={tema.estilo([styles.vacio, { marginBottom: 12 }])}>
                  Si el viaje no puede seguir (el paquete llegó dañado, el chofer tuvo un inconveniente o el cliente reportó una falla), cancelalo: se devuelve el importe, se archiva y les avisamos al cliente y al chofer.
                </Text>
              )}
              <View style={tema.estilo(styles.accionesFila)}>
                {puedeCancelarComoEquipo && cancelablePorEquipo && (
                  <TouchableOpacity
                    style={tema.estilo([styles.boton, styles.botonPeligro, procesando && styles.botonDeshabilitado])}
                    disabled={procesando}
                    onPress={() => setConfirmacion("cancelarEquipo")}
                    accessibilityRole="button"
                  >
                    <Text style={tema.estilo(styles.botonPeligroTexto)}>Cancelar envío</Text>
                  </TouchableOpacity>
                )}
{puedeReembolsar && (
                <TouchableOpacity
                  style={tema.estilo([
                    styles.boton,
                    styles.botonNeutro,
                    (!pagoAprobado || procesando) && styles.botonDeshabilitado,
                  ])}
                  disabled={!pagoAprobado || procesando}
                  onPress={() => setConfirmacion("devolver")}
                >
                  <Text style={tema.estilo(styles.botonNeutroTexto)}>
                    {pagoAprobado ? "Devolver el importe" : "Nada que devolver"}
                  </Text>
                </TouchableOpacity>
                )}

              </View>
            </View>
          )}
        </View>
      </ScrollView>

      <Confirmacion
        visible={!!devolucionManual}
        ocupado={procesando}
        titulo="¿Ya hiciste la devolución?"
        textoConfirmar="Sí, ya la hice"
        textoCancelar="Todavía no"
        detalle={
          devolucionManual
            ? `Confirmá solo si ya devolviste ${importeExacto(devolucionManual.monto)} ${devolucionManual.moneda} desde el panel de la pasarela. El pago ${devolucionManual.codigo} va a figurar como devuelto y le avisamos al cliente.`
            : ""
        }
        onCancelar={() => {
          setDevolucionManual(null);
          setReferenciaDevolucion("");
        }}
        onConfirmar={() => void confirmarDevolucionManual()}
      >
        <TextInput
          style={tema.estilo(styles.campoReferencia)}
          value={referenciaDevolucion}
          onChangeText={setReferenciaDevolucion}
          placeholder="Número de operación de la devolución (opcional)"
          placeholderTextColor={tema.color(COLORS.muted)}
          maxLength={120}
          accessibilityLabel="Número de operación de la devolución"
        />
      </Confirmacion>
      <Confirmacion
        visible={confirmacion === "devolver"}
        ocupado={procesando}
        titulo="¿Devolver el importe?"
        detalle="Se solicitará la devolución del pago aprobado de este envío. Revisá el código y el importe antes de confirmar."
        onCancelar={() => setConfirmacion(null)}
        onConfirmar={() => {
          void confirmarDevolucion().finally(() => setConfirmacion(null));
        }}
      />
      <Confirmacion
        visible={confirmacion === "cancelar"}
        ocupado={procesando}
        titulo="¿Cancelar el envío?"
        textoCancelar="Volver"
        textoConfirmar="Sí, cancelar el envío"
        detalle={
          estaPago
            ? "El envío se cancela y te devolvemos el importe al medio de pago original. No se puede deshacer."
            : "El envío se cancela y ya no vas a poder pagarlo. No se puede deshacer."
        }
        onCancelar={() => setConfirmacion(null)}
        onConfirmar={() => {
          void confirmarCancelacion().finally(() => setConfirmacion(null));
        }}
      />
      <Confirmacion
        visible={confirmacion === "cancelarEquipo"}
        ocupado={procesando}
        titulo="¿Cancelar el envío?"
        textoCancelar="Volver"
        textoConfirmar="Sí, cancelar y archivar"
        detalle={`Se cancela para el cliente y para el chofer${estaPago ? ", se devuelve el importe al medio de pago" : ""} y el envío queda archivado. Les mostramos el motivo a los dos. No se puede deshacer.`}
        onCancelar={() => {
          setConfirmacion(null);
          setMotivoCancelacion("");
        }}
        onConfirmar={() => {
          if (motivoCancelacion.trim().length < 5) {
            mostrar("error", "Falta el motivo", "Escribí por qué se cancela: se lo mostramos al cliente y al chofer.");
            return;
          }
          void confirmarCancelacionEquipo();
        }}
      >
        <TextInput
          style={tema.estilo(styles.campoReferencia)}
          value={motivoCancelacion}
          onChangeText={setMotivoCancelacion}
          placeholder="Motivo (por ejemplo, el paquete llegó dañado)"
          placeholderTextColor={tema.color(COLORS.muted)}
          maxLength={200}
          accessibilityLabel="Motivo de la cancelación"
        />
      </Confirmacion>
      <ToastStack toasts={toasts} onCerrar={cerrar} />
    </SafeAreaView>
  );
}
