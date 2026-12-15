import { RADIOS } from "../theme/diseno";
import { useTema } from "../hooks/useTema";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  useWindowDimensions,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { styles, COLORS } from "../styles/SoporteStyles";
import { enviarMensaje, escucharChat, obtenerChat, type EstadoChat } from "../services/chatEnvioService";
import {
  estadoDeLectura,
  horaMensaje,
  itemsDelChat,
  MAX_TEXTO_CHAT,
  problemaParaEnviar,
  unirMensajes,
  type MensajeChat,
} from "../helpers/chat";
import { Accion, Fecha, Hilo, Entrada } from "../components/Conversacion";
import Icono from "../components/Icono";
import { useMovimientoReducido } from "../hooks/useMovimientoReducido";

const SONDEO_CON_REALTIME_MS = 30_000;
const SONDEO_SIN_REALTIME_MS = 5_000;

const NOMBRE_AUTOR = { cliente: "Cliente", chofer: "Chofer" } as const;

// RF13: conversación entre el cliente y el chofer de un envío.
type Navegacion = { navigate: (ruta: "DetalleEnvio", params: { codigo: string }) => void };

export default function ChatEnvioScreen({ navigation, route }: { navigation: Navegacion; route: { params: { codigo: string } } }) {
  const codigo: string = route?.params?.codigo;
  return <Chat key={codigo} codigo={codigo} navigation={navigation} />;
}

function Chat({ codigo, navigation }: { codigo: string; navigation: Navegacion }) {
  const tema = useTema();
  const [chat, setChat] = useState<EstadoChat | null>(null);
  const [mensajes, setMensajes] = useState<MensajeChat[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState("");
  const [foto, setFoto] = useState<{ uri: string; base64: string } | null>(null);
  const [visor, setVisor] = useState({ visible: false, uri: "" });
  const cerrarFoto = () => setVisor(prev => ({ ...prev, visible: false }));
  const reducido = useMovimientoReducido();
  const { width, height } = useWindowDimensions();
  const lado = Math.min(width * 0.63, height * 0.54, 360);
  const [periodico, setPeriodico] = useState(false);
  const ocupado = useRef(false);
  const aplicada = useRef(0);
  const version = useRef(0);
  const invalidarConsultas = useCallback(() => { aplicada.current = ++version.current; }, []);
  const envioId = chat?.envioId;

  const cargar = useCallback(async () => {
    const solicitud = ++version.current;
    const r = await obtenerChat(codigo);
    if (solicitud <= aplicada.current) return;
    aplicada.current = solicitud;
    if (r.exito) {
      setChat(r.chat);
      setMensajes(r.mensajes);
      setError("");
    } else {
      setError(r.error);
    }
    setCargando(false);
  }, [codigo]);

  useEffect(() => {
    void cargar();
    return invalidarConsultas;
  }, [cargar, invalidarConsultas]);

  useEffect(() => {
    let activo = true;
    let suscripcion: { cerrar: () => void } | null = null;
    let intervalo = setInterval(cargar, SONDEO_SIN_REALTIME_MS);
    if (envioId != null) {
      void escucharChat(envioId, () => { if (activo) void cargar(); }, conectado => {
        if (!activo) return;
        setPeriodico(!conectado);
        clearInterval(intervalo);
        intervalo = setInterval(cargar, conectado ? SONDEO_CON_REALTIME_MS : SONDEO_SIN_REALTIME_MS);
        if (conectado) void cargar();
      }).then(s => {
        if (!activo) s?.cerrar();
        else {
          suscripcion = s;
          if (!s) setPeriodico(true);
        }
      }).catch(() => { if (activo) setPeriodico(true); });
    }
    return () => {
      activo = false;
      clearInterval(intervalo);
      suscripcion?.cerrar();
    };
  }, [cargar, envioId]);

  const elegirFoto = async (desdeCamara: boolean) => {
    setErrorEnvio("");
    try {
      if (desdeCamara) {
        const permiso = await ImagePicker.requestCameraPermissionsAsync();
        if (!permiso.granted) {
          setErrorEnvio("Necesitamos la cámara para sacar la foto. Habilitala en los ajustes del teléfono.");
          return;
        }
      }
      const opciones: ImagePicker.ImagePickerOptions = { quality: 0.5, base64: true, mediaTypes: ["images"] };
      const r = desdeCamara ? await ImagePicker.launchCameraAsync(opciones) : await ImagePicker.launchImageLibraryAsync(opciones);
      const recurso = r.canceled ? null : r.assets?.[0];
      const base64 = recurso?.base64 ?? (recurso?.uri.startsWith("data:") ? recurso.uri : null);
      if (!recurso || !base64) return;
      const problema = problemaParaEnviar("", base64);
      if (problema) setErrorEnvio(problema);
      else setFoto({ uri: recurso.uri, base64 });
    } catch {
      setErrorEnvio(desdeCamara ? "No pudimos abrir la cámara. Probá elegir la foto de la galería." : "No pudimos abrir tus fotos.");
    }
  };

  // En el teléfono se elige entre la cámara y la galería; en la web, un archivo.
  const pedirFoto = () => {
    if (Platform.OS === "web") return void elegirFoto(false);
    Alert.alert("Mandar una foto", undefined, [
      { text: "Sacar una foto", onPress: () => void elegirFoto(true) },
      { text: "Elegir de la galería", onPress: () => void elegirFoto(false) },
      { text: "Cancelar", style: "cancel" },
    ]);
  };

  const enviar = async () => {
    const problema = problemaParaEnviar(texto, foto?.base64 ?? null);
    if (ocupado.current || enviando) return;
    if (problema) {
      setErrorEnvio(problema ?? "");
      return;
    }
    ocupado.current = true;
    setEnviando(true);
    setErrorEnvio("");
    let r;
    try {
      r = await enviarMensaje(codigo, { texto: texto.trim() || undefined, foto: foto?.base64 ?? null });
    } catch {
      setErrorEnvio("No se pudo enviar el mensaje. Volvé a intentarlo.");
      return;
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
    if (r.exito) {
      invalidarConsultas();
      setTexto("");
      setFoto(null);
      setMensajes((previos) => unirMensajes(previos, [r.mensaje]));
    } else {
      setErrorEnvio(r.error);
      if (r.cerrado) void cargar();
    }
  };

  const titulo = chat?.contraparte
    ? chat.contraparte.rol === "chofer"
      ? `Chat con ${chat.contraparte.nombre}, tu chofer`
      : `Chat con ${chat.contraparte.nombre}, el cliente`
    : "Conversación del envío";
  const historial = useMemo(() => {
    const lectura = estadoDeLectura(mensajes);
    return itemsDelChat(mensajes).map((item) =>
      item.tipo === "dia" ? (
        <Fecha key={item.clave} texto={item.etiqueta} />
      ) : (
        <View key={item.clave} style={tema.estilo([styles.burbujaFila, item.mensaje.propio && styles.burbujaFilaPropia])}>
          <View style={tema.estilo([styles.burbuja, item.mensaje.propio ? styles.burbujaPropia : styles.burbujaBot])}>
            {!item.mensaje.propio && chat?.rol === "personal" ? (
              <Text style={tema.estilo([styles.autor, styles.autorBot])}>{NOMBRE_AUTOR[item.mensaje.autor]}</Text>
            ) : null}
            {item.mensaje.foto ? (
              item.mensaje.foto.url ? (
                <Pressable
                  onPress={() => setVisor({ visible: true, uri: item.mensaje.foto?.url ?? "" })}
                  accessibilityRole="imagebutton"
                  accessibilityLabel={item.mensaje.propio ? "Foto que mandaste. Tocá para ampliarla." : "Foto recibida. Tocá para ampliarla."}
                  style={tema.estilo({ marginBottom: item.mensaje.texto ? 8 : 0 })}
                >
                  <Image
                    source={{ uri: item.mensaje.foto.url }}
                    style={{ width: lado, maxWidth: "100%", height: lado, borderRadius: RADIOS.imagen, backgroundColor: tema.colores.campo }}
                    resizeMode="contain"
                  />
                </Pressable>
              ) : (
                <Text style={tema.estilo([styles.hora, { marginTop: 0, marginBottom: 4 }])}>📷 Foto no disponible</Text>
              )
            ) : null}
            {item.mensaje.texto ? (
              <Text style={tema.estilo(styles.mensajeTexto)} selectable>
                {item.mensaje.texto}
              </Text>
            ) : null}
            <Text style={tema.estilo(styles.hora)}>
              {horaMensaje(item.mensaje.creadoEn)}
              {lectura?.id === item.mensaje.id ? ` · ${lectura.texto}` : ""}
            </Text>
          </View>
        </View>
      ),
    );
  }, [mensajes, chat?.rol, tema, lado]);

  return (
    <SafeAreaView style={tema.estilo(styles.safeArea)} edges={["bottom"]}>
      <KeyboardAvoidingView style={styles.marco} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={tema.estilo(styles.header)}>
          <View style={tema.estilo(styles.simbolo)}>
            <Icono nombre={chat?.contraparte?.rol === "chofer" ? "truck" : "person"} color={COLORS.accent} />
          </View>
          <View style={styles.headerTextos}>
            <Text style={tema.estilo(styles.kicker)}>Envío {codigo}</Text>
            <Text accessibilityRole="header" style={tema.estilo(styles.titulo)}>{titulo}</Text>
          </View>
          <Accion accessibilityLabel="Ver detalle del envío" style={styles.volver}
            onPress={() => navigation.navigate("DetalleEnvio", { codigo })}>
            <Icono nombre="box" color={COLORS.accent} />
          </Accion>
        </View>
        {chat && (error || periodico) ? (
          <Text accessibilityLiveRegion="polite" style={tema.estilo(styles.vacio)}>
            {error ? error + " Reintentando…" : "Actualización periódica cada 5 segundos"}
          </Text>
        ) : null}

        {cargando ? (
          <View style={tema.estilo(styles.centrado)}>
            <ActivityIndicator color={tema.color(COLORS.accent)} />
          </View>
        ) : error && !chat ? (
          <View style={tema.estilo(styles.centrado)}>
            <Text style={tema.estilo(styles.vacio)}>{error} Reintentando…</Text>
          </View>
        ) : (
          <Hilo ultimo={mensajes[mensajes.length - 1]?.id}>
            {mensajes.length === 0 ? (
              <Text style={tema.estilo([styles.vacio, { textAlign: "center", marginTop: 24 }])}>
                {chat?.abierto
                  ? chat.rol === "cliente"
                    ? "Escribile al chofer para coordinar la entrega: un timbre que no anda, dónde dejar el paquete o quién recibe."
                    : "Escribile al cliente para coordinar el retiro o la entrega."
                  : "Este envío no tiene mensajes."}
              </Text>
            ) : null}
            {historial}
          </Hilo>
        )}

        {!cargando && chat ? (
          chat.abierto ? (
            <View style={tema.estilo(styles.composer)}>
              {errorEnvio ? (
                <Text accessibilityRole="alert" style={tema.estilo({ color: "#FF6B6B", fontSize: 12.5 })}>
                  {errorEnvio}
                </Text>
              ) : null}
              {foto ? (
                <View style={tema.estilo({ flexDirection: "row", alignItems: "center", gap: 10 })}>
                  <Image source={{ uri: foto.uri }} style={{ width: 56, height: 56, borderRadius: RADIOS.imagen }} accessibilityLabel="Foto elegida" />
                  <Text style={tema.estilo([styles.vacio, { flex: 1 }])}>La foto se manda con el mensaje.</Text>
                  <TouchableOpacity
                    disabled={enviando}
                    onPress={() => setFoto(null)}
                    accessibilityRole="button"
                    accessibilityLabel="Quitar la foto"
                    style={tema.estilo({ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" })}
                  >
                    <Text style={tema.estilo(styles.quitar)}>✕</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
              <Entrada foto texto={texto} cambiar={setTexto} enviando={enviando}
                adjunto={!!foto} elegir={pedirFoto} enviar={enviar} maxLength={MAX_TEXTO_CHAT} />
            </View>
          ) : (
            <View style={tema.estilo(styles.composer)}>
              <Text style={tema.estilo(styles.vacio)}>{chat.motivo}</Text>
            </View>
          )
        ) : null}
      </KeyboardAvoidingView>
      <Modal supportedOrientations={["portrait", "portrait-upside-down", "landscape-left", "landscape-right"]}
          visible={visor.visible} transparent animationType={reducido ? "none" : "fade"} onRequestClose={cerrarFoto}>
        <Pressable
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.92)", alignItems: "center", justifyContent: "center", padding: 16 }}
          onPress={cerrarFoto}
          accessibilityRole="button"
          accessibilityLabel="Cerrar la foto"
        >
          {visor.uri ? (
            <Image source={{ uri: visor.uri }} style={{ width: "100%", height: "85%" }} resizeMode="contain" accessibilityLabel="Foto ampliada" />
          ) : null}
          <Text style={{ color: "#FFF", marginTop: 12, fontFamily: "Poppins_500Medium" }}>Tocá para cerrar</Text>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
