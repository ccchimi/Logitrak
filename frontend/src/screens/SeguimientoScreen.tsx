import { useTema } from "../hooks/useTema";
import { useMovimientoReducido } from "../hooks/useMovimientoReducido";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { DISENO as D, RADIOS } from "../theme/diseno";
import Icono from "../components/Icono";
import { styles } from "../styles/SeguimientoStyles";
import { importeExacto } from "../helpers/formato";
import MapaSeguimiento from "../components/MapaSeguimiento";
import Boton from "../components/Boton";
import { estadoVisible } from "../services/viajesService";
import { useToasts } from "../components/Toasts";
import { analizarDireccion } from "../services/botLogistica";
import {
  ORIGEN,
  DESTINO,
  geocodificarDireccion,
  type PuntoRuta,
} from "../services/seguimientoService";
import { obtenerEnvio, type Envio } from "../services/enviosService";
import { escucharEnvio, type SuscripcionEnvio } from "../services/realtimeEnvios";
import { detalleUbicacion, type UbicacionChofer } from "../helpers/ubicacion";

const SLA_DEMO_SEG = 1200;

const ETAPAS = [
  {
    titulo: "Buscando transportista",
    detalle: "El envío ya está publicado y esperamos que un chofer lo tome.",
  },
  {
    titulo: "Chofer en camino al retiro",
    detalle: "La unidad ya está en movimiento hacia el punto de retiro.",
  },
  {
    titulo: "Paquete en viaje al destino",
    detalle: "La carga está en ruta y podés seguirla en el mapa.",
  },
  {
    titulo: "Envío entregado",
    detalle: "La carga se entregó en el destino.",
  },
];

const ETAPA_POR_ESTADO: Record<string, number> = {
  pendiente: 0,
  asignado: 1,
  en_viaje: 2,
  entregado: 3,
};

const SONDEO_CON_REALTIME_MS = 60000;
const SONDEO_SIN_REALTIME_MS = 10000;

async function resolverPuntoNativo(texto: string): Promise<(PuntoRuta & { aproximado?: boolean }) | null> {
  const punto = await geocodificarDireccion(texto);
  if (punto) return punto;

  const analisis = analizarDireccion(texto);
  if (analisis.localidad) {
    return {
      aproximado: true,
      latitude: analisis.localidad.lat,
      longitude: analisis.localidad.lng,
      direccion: texto,
    };
  }
  return null;
}

export default function SeguimientoScreen({ navigation, route }: any) {
  const tema = useTema();
  const { width, height } = useWindowDimensions();
  const esDesktop = width >= 1000 || (width >= 640 && height < 500);
  const { toasts, mostrar, cerrar } = useToasts();

  const envioCodigo: string | null = route?.params?.envioCodigo ?? null;
  // Al abrir un envío real solo con su código (desde el panel), las
  // direcciones y los datos salen del propio envío y no de la demostración.
  const [delEnvio, setDelEnvio] = useState<Envio | null>(null);
  const [estado, setEstado] = useState("");
  const [fallo, setFallo] = useState(false);
  const [intento, reintentar] = useState(0);
  const propio = delEnvio?.codigo === envioCodigo ? delEnvio : null;
  const origenTxt = propio?.origen ?? route?.params?.origen;
  const destinoTxt = propio?.destino ?? route?.params?.destino;
  const producto = propio?.descripcionCarga ?? route?.params?.producto;
  const vehiculo = propio?.vehiculoNombre ?? route?.params?.vehiculo;
  const precio = propio?.precio ?? route?.params?.precio;
  const referencia = envioCodigo ?? route?.params?.referencia ?? "Demostración";
  const [ahora, setAhora] = useState(Date.now);
  const [sla, setSla] = useState<{
    codigo: string | null;
    vence: number;
    total: number;
    entregado: number | null;
  } | null>(null);
  const [etapa, setEtapa] = useState(0);
  const [chofer, setChofer] = useState<string | null>(null);
  const [choferDetalle, setChoferDetalle] = useState<string | null>(null);
  // undefined: seguimiento de demostración (sin envío real), el mapa anima
  // un recorrido. null: envío real sin posición del chofer todavía.
  const [ubicacionChofer, setUbicacionChofer] = useState<UbicacionChofer | null | undefined>(
    envioCodigo ? null : undefined,
  );
  const [viajeEnCurso, setViajeEnCurso] = useState(false);
  const [origenPunto, setOrigenPunto] = useState<PuntoRuta | null>(null);
  const [destinoPunto, setDestinoPunto] = useState<PuntoRuta | null>(null);
  const [buscando, setBuscando] = useState(true);
  const [geoError, setGeoError] = useState<string | null>(null);

  const slaAvisadoRef = useRef(false);
  const reducido = useMovimientoReducido();
  const [liveAnim] = useState(() => new Animated.Value(0.4));

  useEffect(() => {
    if (reducido || !viajeEnCurso) {
      liveAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(liveAnim, {
          toValue: 1,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(liveAnim, {
          toValue: 0.4,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [liveAnim, reducido, viajeEnCurso]);

  useEffect(() => {
    slaAvisadoRef.current = false;
    const inicio = Date.now();
    setAhora(inicio);
    setSla(envioCodigo ? null : {
      codigo: null, vence: inicio + SLA_DEMO_SEG * 1000, total: SLA_DEMO_SEG, entregado: null,
    });
  }, [envioCodigo, referencia]);

  const plazo = sla?.codigo === envioCodigo ? sla : null;
  const necesitaReloj = !!(viajeEnCurso && ubicacionChofer) ||
    !!(plazo && plazo.entregado === null && ahora <= plazo.vence);
  useEffect(() => {
    if (!necesitaReloj) return;
    const intervalo = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [necesitaReloj]);

  useEffect(() => {
    if (!envioCodigo) return;

    let activo = true;
    let etapaPrevia = -1;
    let suscripcion: SuscripcionEnvio | null = null;
    let escuchando = false;
    let intervalo: ReturnType<typeof setInterval> | null = null;
    const programar = (ms: number) => {
      if (intervalo) clearInterval(intervalo);
      intervalo = setInterval(() => void sondear(), ms);
    };

    let consultando = false;
    let cambioPendiente = false;
    let enRuta = false;
    let versionGPS = 0;
    const sondear = async (porEvento = false) => {
      if (!activo) return;
      if (consultando) {
        if (porEvento) cambioPendiente = true;
        return;
      }
      consultando = true;
      const gps = versionGPS;
      const datos = await obtenerEnvio(envioCodigo).catch(() => null);
      consultando = false;
      if (!activo) return;
      if (cambioPendiente) {
        cambioPendiente = false;
        void sondear();
      }
      setFallo(!datos);
      if (!datos) return;

      const { envio, eventos } = datos;
      setAhora(Date.now());
      setDelEnvio(envio);
      setEstado(estadoVisible(envio, datos.pagos));
      const enCurso = envio.estado === "asignado" || envio.estado === "en_viaje";
      setViajeEnCurso(enCurso);
      enRuta = enCurso;
      if (!enCurso) setUbicacionChofer(null);
      else if (gps === versionGPS) setUbicacionChofer(datos.ubicacionChofer ?? null);

      if (!escuchando) {
        escuchando = true;
        void escucharEnvio(
          envio.id,
          () => void sondear(true),
          (conectado) => {
            if (activo) programar(conectado ? SONDEO_CON_REALTIME_MS : SONDEO_SIN_REALTIME_MS);
          },
          (u) => {
            if (activo && enRuta) { versionGPS++; setAhora(Date.now()); setUbicacionChofer(u); }
          },
        ).then((s) => {
          if (activo) suscripcion = s;
          else s?.cerrar();
        });
      }
      const vence = Date.parse(envio.slaVenceEn ?? "");
      setSla(Number.isFinite(vence) && envio.slaMin && envio.estado !== "cancelado"
        ? { codigo: envioCodigo, vence, total: envio.slaMin * 60,
            entregado: (envio.retiradoEn ?? envio.entregadoEn) ? Date.parse((envio.retiradoEn ?? envio.entregadoEn)!) : null }
        : null);
      if (!slaAvisadoRef.current && eventos.some((evento) => evento.tipo === "sla_excedido")) {
        slaAvisadoRef.current = true;
        mostrar("alerta", "SLA excedido", "Se acreditó un cupón de compensación en tu perfil.");
      }
      const nuevaEtapa = ETAPA_POR_ESTADO[envio.estado] ?? 0;
      setEtapa(nuevaEtapa);

      if (!envio.choferNombre) { setChofer(null); setChoferDetalle(null); } else {
        setChofer(envio.choferNombre);
        setChoferDetalle(
          [envio.choferVehiculo, envio.choferCodigo]
            .filter(Boolean)
            .join(" · ") || null,
        );
      }

      if (etapaPrevia !== -1 && nuevaEtapa !== etapaPrevia) {
        if (nuevaEtapa === 1 && envio.choferNombre) {
          mostrar(
            "info",
            "Chofer asignado",
            `${envio.choferNombre} va en camino en ${envio.choferVehiculo ?? "su unidad"}.`,
          );
        } else if (nuevaEtapa === 2) {
          mostrar(
            "info",
            "Paquete retirado",
            "La carga ya viaja hacia el destino.",
          );
        } else if (nuevaEtapa === 3) {
          mostrar("exito", "Envío entregado", "La carga llegó a destino.");
        }
      }
      etapaPrevia = nuevaEtapa;
    };

    void sondear();
    programar(SONDEO_SIN_REALTIME_MS);

    return () => {
      activo = false;
      if (intervalo) clearInterval(intervalo);
      suscripcion?.cerrar();
    };
  }, [envioCodigo, mostrar, intento]);

  const tiempoRestante = plazo
    ? Math.max(0, Math.ceil((plazo.vence - (plazo.entregado ?? ahora)) / 1000))
    : null;

  useEffect(() => {
    if (!envioCodigo && tiempoRestante === 0 && !slaAvisadoRef.current) {
      slaAvisadoRef.current = true;
      mostrar("alerta", "SLA excedido", "El envío superó el plazo comprometido.");
    }
  }, [tiempoRestante, mostrar, envioCodigo]);

  useEffect(() => {
    let activo = true;
    (async () => {
      setBuscando(true);
      setGeoError(null);

      if (!origenTxt || !destinoTxt) {
        if (envioCodigo) return; // espera las direcciones del envío
        if (activo) {
          setOrigenPunto(ORIGEN);
          setDestinoPunto(DESTINO);
          setBuscando(false);
        }
        return;
      }

      const resolver = (direccion: string) => Platform.OS === "web"
        ? { latitude: 0, longitude: 0, direccion }
        : resolverPuntoNativo(direccion).catch(() => null);
      const [o, d] = await Promise.all([resolver(origenTxt), resolver(destinoTxt)]);
      if (!activo) return;

      if ((o && "aproximado" in o) || (d && "aproximado" in d)) {
        mostrar("alerta", "Ubicación aproximada", "Una dirección se ubicó por localidad, sin la altura exacta.");
      }
      setOrigenPunto(o);
      setDestinoPunto(d);

      const faltan: string[] = [];
      if (!o) faltan.push(`origen ("${origenTxt}")`);
      if (!d) faltan.push(`destino ("${destinoTxt}")`);
      setGeoError(
        faltan.length
          ? `No se pudo ubicar el ${faltan.join(" ni el ")}. Verificá que sea una dirección válida.`
          : null,
      );
      setBuscando(false);
    })();
    return () => {
      activo = false;
    };
  }, [origenTxt, destinoTxt, envioCodigo, intento, mostrar]);

  const formatearTiempo = (segundosTotales: number) => {
    const minutos = Math.floor(segundosTotales / 60);
    const segundos = segundosTotales % 60;
    return `${minutos.toString().padStart(2, "0")}:${segundos.toString().padStart(2, "0")}`;
  };

  const estadoConsulta = fallo ? "Sin conexión" : "Consultando envío…";
  const puntoReal = viajeEnCurso && propio ? ubicacionChofer ?? null : null;
  const etiquetaPlazo = plazo?.entregado ? "Retiro dentro del plazo" : "Tiempo para el retiro";
  const etapaVisible = !envioCodigo || ["Buscando chofer", "Chofer asignado", "En viaje", "Entregado"].includes(estado);
  const aviso = toasts[toasts.length - 1];
  const slaVencido = plazo && (plazo.entregado ?? ahora) > plazo.vence;
  const prefijoPlazo = plazo?.entregado && !slaVencido ? "Sobraron " : "";
  const textoPlazo = tiempoRestante === null ? "—" : `${prefijoPlazo}${formatearTiempo(tiempoRestante)}`;
  const progresoSla = plazo && tiempoRestante !== null ? Math.min(1, tiempoRestante / plazo.total) : 0;

  function renderMapa() {
    if (fallo && !propio) return (
      <View style={tema.estilo(styles.estadoMapa)}>
        <Text accessibilityRole="alert" style={tema.estilo(styles.estadoMapaError)}>No pudimos consultar el envío.</Text>
        <Boton texto="Reintentar" onPress={() => { setFallo(false); reintentar(i => i + 1); }} />
      </View>
    );
    if (buscando) return (
      <View style={tema.estilo(styles.estadoMapa)}>
        <ActivityIndicator color={tema.color(D.amarillo)} />
        <Text style={tema.estilo(styles.estadoMapaTexto)}>Localizando direcciones…</Text>
      </View>
    );
    if (origenPunto && destinoPunto) return (
      <MapaSeguimiento
        origen={origenPunto}
        destino={destinoPunto}
        chofer={chofer ?? "Chofer logitrak"}
        ubicacionChofer={envioCodigo ? puntoReal : undefined}
        onEvento={(e) => { if (e.tipo !== "exito") mostrar(e.tipo, e.titulo, e.detalle); }}
      />
    );
    return (
      <View style={tema.estilo(styles.estadoMapa)}>
        <Text style={tema.estilo(styles.estadoMapaError)}>
          {geoError ?? "No pudimos ubicar las direcciones."}
        </Text>
        <TouchableOpacity accessibilityRole="button" onPress={() => navigation.goBack()}>
          <Text style={tema.estilo(styles.botonVolverTexto)}>Corregir dirección</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View
      style={tema.estilo([
        layout.root,
        { flexDirection: esDesktop ? "row-reverse" : "column" },
      ])}
    >
      <View style={tema.estilo(esDesktop ? { flex: 1 } : { height: "48%" })}>
        {renderMapa()}
      </View>
      <ScrollView
        style={tema.estilo(esDesktop ? { width: "42%", maxWidth: 510 } : { flex: 1 })}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        {fallo && propio && <Text accessibilityRole="alert" style={[tema.estilo(layout.aviso), { color: tema.colores.error }]}>
          No se pudo actualizar. Mostramos los últimos datos disponibles.
        </Text>}
        {aviso && (
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${aviso.titulo}. ${aviso.detalle ?? ""}. Cerrar aviso`}
            onPress={() => cerrar(aviso.id)} style={tema.estilo(layout.aviso)}>
            <Text accessibilityLiveRegion="polite" style={tema.estilo(layout.value)}>{aviso.titulo} · Cerrar</Text>
            <Text style={tema.estilo(layout.muted)}>{aviso.detalle}</Text>
          </TouchableOpacity>
        )}
        <View style={tema.estilo(layout.driver)}>
          <View style={tema.estilo(layout.avatar)}>
            <Icono nombre="person" color={D.fondo} size={28} />
          </View>
          <View style={tema.estilo({ flex: 1 })}>
            <Text style={tema.estilo(layout.title)}>
              {envioCodigo ? estado || estadoConsulta : "Demostración"}
            </Text>
            <Text style={tema.estilo(layout.value)}>
              {chofer ?? referencia}
            </Text>
            <Text style={tema.estilo(layout.muted)}>{chofer ? choferDetalle ?? referencia : null}</Text>
            {envioCodigo && viajeEnCurso ? (
              <Text style={[layout.muted, { color: tema.colores.secundario }]}>
                {ubicacionChofer ? detalleUbicacion(ubicacionChofer, ahora) : "Esperando la ubicación del chofer…"}
              </Text>
            ) : null}
          </View>
        </View>
        <View style={{ paddingHorizontal: 18, paddingBottom: 10 }}>
          {etapaVisible && (
            <View style={{ flexDirection: "row", gap: 5, marginVertical: 12 }}>
              {ETAPAS.map((paso, i) => (
                <Animated.View key={paso.titulo} style={{ flex: 1, height: 5, borderRadius: RADIOS.progreso,
                  backgroundColor: i <= etapa ? tema.colores.acento : tema.colores.borde,
                  opacity: i === etapa && viajeEnCurso ? liveAnim : 1 }} />
              ))}
            </View>
          )}
          {etapaVisible && <Text style={tema.estilo(layout.muted)}>{ETAPAS[etapa].detalle}</Text>}
          {envioCodigo && <Boton texto={etapa === 3 ? "Ver entrega y comprobantes" : "Ver detalle del envío"}
            onPress={() => navigation.navigate("DetalleEnvio", { codigo: envioCodigo })} />}
        </View>
        {[
          ["Retiro", origenTxt ?? (envioCodigo ? "—" : ORIGEN.direccion)],
          ["Entrega", destinoTxt ?? (envioCodigo ? "—" : DESTINO.direccion)],
        ].map(([label, value]) => (
          <View key={label} style={tema.estilo(layout.address)}>
            <Icono nombre="pin" color={tema.color("#BBB")} size={26} />
            <View style={tema.estilo({ flex: 1 })}>
              <Text style={tema.estilo(layout.muted)}>{label}</Text>
              <Text style={tema.estilo(layout.value)}>{value}</Text>
            </View>
          </View>
        ))}
        <View style={tema.estilo(layout.details)}>
          <Text style={tema.estilo(layout.title)}>Datos del envío</Text>
          <Text style={tema.estilo(layout.muted)}>{[producto, vehiculo].filter(Boolean).join(" · ")}</Text>
          {typeof precio === "number" && (
            <Text style={tema.estilo(layout.value)}>Cotización · {importeExacto(precio)}</Text>
          )}
          {plazo && <>
          <View style={tema.estilo(layout.sla)}>
            <Text style={tema.estilo(layout.muted)}>
              {slaVencido ? "SLA excedido" : etiquetaPlazo}
            </Text>
            {/* Ya retirado: el número es lo que sobró del plazo, no una hora. */}
            <Text style={tema.estilo(layout.value)}>
              {textoPlazo}
            </Text>
          </View>
          <View style={tema.estilo({ height: 4, backgroundColor: "#444", marginTop: 14 })}>
            <View
              style={tema.estilo({
                height: 4,
                width: `${Math.round(progresoSla * 100)}%`,
                backgroundColor: D.amarillo,
              })}
            />
          </View>
          </>}
          <TouchableOpacity accessibilityRole="button"
            style={tema.estilo({ paddingVertical: 20 })}
            onPress={() => navigation.navigate("Home", undefined, { pop: true })}
          >
            <Text
              style={tema.estilo({ color: D.amarillo, fontFamily: D.cuerpo, fontSize: 12 })}
            >
              Volver al panel principal
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

    </View>
  );
}
const layout = StyleSheet.create({
  root: { flex: 1, backgroundColor: D.fondo },
  aviso: { padding: 12, margin: 12, borderRadius: RADIOS.contenedor, backgroundColor: D.tarjeta },
  driver: {
    flexDirection: "row",
    gap: 18,
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: D.borde,
    alignItems: "center",
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: RADIOS.imagen,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: D.amarillo,
  },
  title: { fontFamily: D.titulo, fontSize: 17, color: "#FFF", marginBottom: 8 },
  value: { fontFamily: D.cuerpo, fontSize: 14, color: "#FFF", lineHeight: 22 },
  muted: {
    fontFamily: D.cuerpo,
    fontSize: 13,
    color: D.secundario,
    lineHeight: 20,
  },
  address: {
    flexDirection: "row",
    alignItems: "center",
    gap: 24,
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: D.borde,
  },
  details: { padding: 18 },
  sla: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 18,
  },
});
