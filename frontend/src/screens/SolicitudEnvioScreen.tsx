import { useTema } from "../hooks/useTema";
import React, { useEffect, useRef, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { styles } from "../styles/SolicitudEnvioStyles";
import {
  analizarDireccion,
  analizarCarga,
  intencion,
  normalizar,
  Cotizacion,
  esAfirmacion,
  esMismaDireccion,
  esNegacion,
  interpretarRespuesta,
} from "../services/botLogistica";
import { crearEnvio } from "../services/enviosService";
import { contextoDeConversacion, cotizarYGuardar } from "../services/solicitudEnvioService";
import {
  CampoEnvio,
  CHAT_STEPS,
  NOMBRE_CAMPO,
  ConfirmacionPendiente,
  EnvioData,
  INITIAL_DATA,
  pasoDelCampo,
  SLA_ENVIO_MIN,
} from "../helpers/pasosSolicitudEnvio";
import { useAnimacionesBoxy } from "../hooks/useAnimacionesBoxy";
import { useEscrituraBoxy } from "../hooks/useEscrituraBoxy";
import { Hilo } from "../components/Conversacion";
import ComposerBoxy from "../components/boxy/ComposerBoxy";
import MensajeChat from "../components/boxy/MensajeChat";
import {
  aceptar, camposParaEditar, corregirBultos, editar, opcionesProblema, proponer, resolverAclaracion,
  resumen, revisar, revisarDatos, siguiente, type Propuesta,
} from "../helpers/dialogoBoxy";
import EvitarTeclado from "../components/EvitarTeclado";

function aceptacionExplicita(texto: string) {
  return normalizar(texto) === "si, exactamente" || (esAfirmacion(texto) && !/^si[, ]/.test(normalizar(texto)));
}

type Props = {
  navigation: { navigate: (nombre: string, datos?: object) => void; addListener: (tipo: "focus", accion: () => void) => () => void };
  route?: { params?: { cuponCodigo?: string } };
};

export default function SolicitudEnvioScreen({ navigation, route }: Props) {
  const tema = useTema();
  // En el teléfono la conversación usa casi todo el ancho.
  const angosto = useWindowDimensions().width < 600;
  const iniciado = useRef(false);
  const solicitoEnvio = useRef(false);
  const enviando = useRef(false);

  const boxy = useEscrituraBoxy();
  const { opacidadPensando } = useAnimacionesBoxy(boxy.pensando);

  const [currentStep, setCurrentStep] = useState(0);
  const [inputValue, setInputValue] = useState("");
  const [envioData, setEnvioData] = useState<EnvioData>(INITIAL_DATA);
  const [confirmacion, setConfirmacion] = useState<ConfirmacionPendiente | null>(null);
  const [cargando, setCargando] = useState(false);
  const [cotizacion, setCotizacion] = useState<Cotizacion | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [sugerencias, setSugerencias] = useState<string[]>([]);
  // Dato que se está corrigiendo después de tocar una respuesta anterior (US-02).
  const [correccion, setCorreccion] = useState<CampoEnvio | null>(null);

  const [saltados, setSaltados] = useState<CampoEnvio[]>([]);
  const [zonas, setZonas] = useState<Propuesta["zonas"]>({});
  const [propuesta, setPropuesta] = useState<(Propuesta & { mensajeId: string }) | null>(null);
  const [intentos, setIntentos] = useState(0);
  const [aclarando, setAclarando] = useState("");
  const [advertencia, setAdvertencia] = useState("");
  const [pesoUnitario, setPesoUnitario] = useState<number>();
  const [turno, setTurno] = useState(0);
  const version = useRef(0);
  const final = currentStep === CHAT_STEPS.length;
  const currentQuestion = CHAT_STEPS[currentStep];
  const preguntaActiva = correccion ? pasoDelCampo(correccion) : currentQuestion;
  const ocupado = boxy.pensando || boxy.escribiendo || cargando || confirmando;
  const { escribir } = boxy;

  useEffect(() => {
    if (iniciado.current) return;
    iniciado.current = true;
    void escribir(CHAT_STEPS[0].question);
  }, [escribir]);

  useEffect(() => () => { version.current++; }, []);

  const procesarEnvio = async () => {
    if (cotizacion || advertencia || !final || correccion || revisarDatos(envioData, true)) return;
    const revision = ++version.current;
    const pensandoId = boxy.agregarPensando();
    setCargando(true);
    const resultado = await cotizarYGuardar(envioData);
    if (revision !== version.current) return;
    boxy.quitarPensando(pensandoId);
    setCargando(false);
    setCotizacion(resultado.cotizacion ?? null);
    setSugerencias(resultado.cotizacion ? ["Editar información", "Nueva cotización"] : revisar);
    await escribir(resultado.texto, resultado.cotizacion ? "result" : "normal", resultado.cotizacion);
  };

  const limpiarPendientes = () => {
    setIntentos(0);
    setAclarando("");
    setConfirmacion(null);
    setPropuesta(null);
    setSugerencias([]);
    setCorreccion(null);
  };

  const avisar = async (mensaje: string, opciones: string[] = []) => {
    setSugerencias(opciones);
    await escribir(mensaje);
  };

  const continuar = async (datos: EnvioData, omitidos: CampoEnvio[], prefacio = "", lugares = zonas) => {
    const paso = siguiente(datos, omitidos);
    const completo = paso === CHAT_STEPS.length;
    const problema = revisarDatos(datos, completo);
    version.current++;
    limpiarPendientes();
    setEnvioData(datos);
    setSaltados(omitidos);
    setCotizacion(null);
    setCurrentStep(paso);
    setAdvertencia(problema?.mensaje ?? "");
    if (problema) {
      const opciones = opcionesProblema(problema.codigo, datos.descripcion);
      return avisar(problema.mensaje, opciones);
    }
    if (completo) return avisar("Revisemos tu envío antes de cotizar.\n" + resumen(datos), revisar);
    const { field, question } = CHAT_STEPS[paso];
    const zona = field === "origen" || field === "destino" ? lugares[field] : "";
    const pregunta = zona ? "Para " + zona + ", indicame calle, altura y localidad." : question;
    const intro = prefacio ? prefacio + "\n\n" : "";
    await escribir(intro + pregunta);
  };

  // Corregir un dato no reinicia la charla: si ya había cotización (o la
  // cotización falló), recotiza con el dato nuevo; si no, sigue con la pregunta
  // en la que estaba.
  const guardarRespuesta = async (field: CampoEnvio, valor: string, mensajeId: string, prefacio = "") => {
    const datos = { ...envioData, [field]: valor };
    const omitidos = saltados.filter(f => f !== field);
    if (!valor) omitidos.push(field);
    const editado = Boolean(correccion || envioData[field]);
    boxy.marcarRespuesta(mensajeId, field, editado);
    if (editado && field === "bultos") datos.descripcion = corregirBultos(datos.descripcion, valor);
    if (field === "descripcion" || field === "peso") setPesoUnitario(undefined);
    if (field === "bultos" && pesoUnitario && valor !== envioData.bultos) {
      const calculado = Math.round(pesoUnitario * Number(valor) * 100) / 100;
      datos.peso = "";
      setInputValue(String(calculado));
      return continuar(datos, omitidos, "Con " + pesoUnitario + " kg por bulto serían " + calculado + " kg. Confirmá o corregí el total.");
    }
    const intro = editado ? "Corregido. Sigo donde estábamos:" : prefacio;
    await continuar(datos, omitidos, intro);
  };

  const empezarCorreccion = (campo: CampoEnvio) => {
    if (ocupado || enviando.current) return;
    limpiarPendientes();
    setCorreccion(campo);
    setInputValue(envioData[campo]);
  };

  const cancelarCorreccion = () => {
    limpiarPendientes();
    setInputValue("");
    if (advertencia) setSugerencias(editar);
    else if (final) setSugerencias(cotizacion ? ["Editar información", "Nueva cotización"] : revisar);
  };

  const pedirEdicion = (campo: CampoEnvio | undefined, comando: string) => {
    if (!campo) return avisar("¿Qué dato querés cambiar?", camposParaEditar(comando));
    empezarCorreccion(campo);
    return escribir("Decime de nuevo " + NOMBRE_CAMPO[campo] + ". Conservamos el resto de los datos.");
  };

  const comandoGeneral = async (accion: ReturnType<typeof intencion>, id: string) => {
    switch (accion.tipo) {
      case "reiniciar": return resetChat();
      case "soporte": return navigation.navigate("Soporte");
      case "resumen": return avisar(resumen(envioData) + "\n" + advertencia, sugerencias.length ? sugerencias : editar);
      case "editar": return pedirEdicion(accion.campo, accion.texto);
      case "atras": return pedirEdicion(CHAT_STEPS[Math.max(0, currentStep - 1)].field, "");
      case "valor": return interpretar(accion.campo, accion.valor, id);
      case "consulta": {
        setTurno(turno + 1);
        const pregunta = propuesta?.pregunta ?? preguntaActiva?.question ?? "Podés revisar el resumen.";
        return avisar(accion.mensaje + "\n" + (advertencia || pregunta), sugerencias);
      }
    }
  };

  const aclarar = (valor: string, mensaje: string, opciones?: string[]) => {
    const carga = analizarCarga(valor);
    setAclarando(carga.estado === "aclaracion" ? valor : "");
    setIntentos(intentos + 1);
    if (intentos >= 2 || normalizar(valor) === "no estoy seguro") {
      return avisar(mensaje + "\nPodés consultar con soporte o escribir otra descripción.", ["Hablar con soporte", "Cambiar descripción"]);
    }
    return avisar(mensaje, opciones);
  };

  const interpretar = async (campo: CampoEnvio, valor: string, id: string) => {
    const r = interpretarRespuesta(campo, valor, contextoDeConversacion(envioData));
    if (r.resultado === "rechazado") {
      if (campo === "descripcion") return aclarar(valor, r.mensajeBot, r.sugerencias);
      return avisar(r.mensajeBot, r.sugerencias);
    }

    // Al corregir el retiro, el destino ya está cargado: tampoco pueden coincidir.
    if (campo === "origen" && envioData.destino && esMismaDireccion(analizarDireccion(valor), analizarDireccion(envioData.destino))) {
      return avisar("El retiro es el mismo punto que la entrega. Necesito otra dirección.");
    }
    if (r.resultado === "confirmar") {
      setConfirmacion({ field: campo, valorNormalizado: r.valorNormalizado, mensajeId: id });
      return avisar(r.mensajeBot, campo === "descripcion" ? [...aceptar, "Corregir descripción"] : aceptar);
    }
    return guardarRespuesta(campo, r.valorNormalizado, id, r.reconocimiento);
  };

  const confirmarDato = async (id: string) => {
    if (propuesta) {
      const datos = { ...envioData, ...propuesta.datos };
      const lugares = { ...zonas, ...propuesta.zonas };
      setZonas(lugares);
      setPesoUnitario(propuesta.unitario);
      boxy.marcarRespuesta(propuesta.mensajeId, "descripcion");
      const aviso = propuesta.ambiguo ? "Me falta saber cuánto pesan todos los bultos juntos." : "Perfecto, ya lo tengo.";
      return continuar(datos, saltados, aviso, lugares);
    }
    if (!confirmacion) return;
    const { field, valorNormalizado, mensajeId } = confirmacion;
    setConfirmacion(null);
    if (field === "descripcion") return interpretar(field, valorNormalizado, mensajeId ?? id);
    return guardarRespuesta(field, valorNormalizado, mensajeId ?? id, "Confirmado.");
  };

  const responderDato = async (valor: string, id: string) => {
    if (confirmacion || propuesta) {
      if (aceptacionExplicita(valor)) return confirmarDato(id);
      setConfirmacion(null);
      setPropuesta(null);
      if (esNegacion(valor)) {
        setAclarando("");
        return avisar("Lo descarté. " + (preguntaActiva?.question ?? "¿Qué querés corregir?"));
      }
    }
    if (advertencia && !correccion) return resolverAdvertencia(valor, id);
    if (!preguntaActiva) {
      if (esNegacion(valor)) return avisar("¿Qué dato querés revisar?", editar);
      if (aceptacionExplicita(valor) || normalizar(valor) === "confirmar y cotizar") return procesarEnvio();
      return avisar("Podés revisar los datos o corregirlos antes de continuar.", cotizacion ? editar : revisar);
    }
    return responderCampo(preguntaActiva.field, valor, id);
  };

  const responderCampo = (field: CampoEnvio, valor: string, id: string) => {
    const respuesta = field === "descripcion" ? resolverAclaracion(aclarando, valor) : valor;
    const propuestaNueva = correccion ? null : proponer(respuesta, field, envioData);
    if (propuestaNueva) {
      setPropuesta({ ...propuestaNueva, mensajeId: id });
      return avisar(propuestaNueva.pregunta, aceptar);
    }
    if (field === "origen" && !correccion && !envioData.descripcion && !/\d/.test(valor)) {
      const inicial = analizarCarga(valor);
      if (inicial.estado === "prohibido") return avisar(inicial.mensaje + " " + CHAT_STEPS[0].question);
      if (inicial.apta || inicial.sugerencia) return interpretar("descripcion", valor, id);
    }
    return interpretar(field, respuesta, id);
  };

  const resolverAdvertencia = (valor: string, id: string) => {
    const n = normalizar(valor);
    if (n === "es una miniatura") return interpretar("descripcion", "Miniatura de " + envioData.descripcion, id);
    if (n === "es una heladera portatil") return interpretar("descripcion", "Heladera portátil", id);
    if (/\d/.test(valor) && advertencia.includes("peso")) return interpretar("peso", valor, id);
    return avisar(advertencia, [...editar, "Hablar con soporte"]);
  };

  const respondiendo = useRef(false);
  const submitAnswer = async (value: string, skipped = false, limpiarCampo = true) => {
    if (respondiendo.current || enviando.current || ocupado) return;
    respondiendo.current = true;
    try {
      await procesarRespuesta(value, skipped, limpiarCampo);
    } finally {
      respondiendo.current = false;
    }
  };

  const procesarRespuesta = async (value: string, skipped = false, limpiarCampo = true) => {
    const cleanValue = value.trim();
    if (!cleanValue && !skipped) return;
    if (cleanValue.length > 500) return avisar("Acortá tu mensaje a 500 caracteres.");
    // Una respuesta que estaba en espera ya salió del campo: no se borra lo que
    // se esté escribiendo ahora para la pregunta siguiente.
    if (limpiarCampo) setInputValue("");
    const id = boxy.agregarDelUsuario(skipped ? "Prefiero no indicarlo" : cleanValue);
    if (skipped && preguntaActiva?.optional && !advertencia) return guardarRespuesta(preguntaActiva.field, "", id);
    const accion = intencion(cleanValue, turno);
    if (accion.tipo !== "dato") return comandoGeneral(accion, id);
    return responderDato(cleanValue, id);
  };

  const handleSend = async () => {
    const cleanValue = inputValue.trim();
    if (!cleanValue && preguntaActiva?.optional && !confirmacion && !advertencia) {
      await submitAnswer("", true);
      return;
    }
    await submitAnswer(cleanValue);
  };

  // Si se aprieta Enter mientras Boxy todavía escribe o procesa la respuesta
  // anterior, la respuesta queda en una cola y se manda sola apenas termina.
  // El campo se vacía en el momento, así lo que se escribe después es la
  // respuesta siguiente y no se pega a la que espera.
  const enEspera = useRef<string[]>([]);
  const [enEsperaVersion, setEnEsperaVersion] = useState(0);
  const manejarEnter = () => {
    const estabaEscribiendo = boxy.saltear();
    if (estabaEscribiendo || ocupado || enEspera.current.length > 0) {
      const texto = inputValue.trim();
      if (texto) {
        enEspera.current.push(texto);
        setInputValue("");
        setEnEsperaVersion((n) => n + 1);
      }
      return;
    }
    void handleSend();
  };
  // La pantalla se actualiza un instante antes de que termine la respuesta
  // anterior (respondiendo): mientras tanto se vuelve a intentar.
  const [reintento, setReintento] = useState(0);
  const enviarEnEspera = useRef(submitAnswer);
  useEffect(() => {
    enviarEnEspera.current = submitAnswer;
  });
  useEffect(() => {
    if (enEspera.current.length === 0 || ocupado || boxy.escribiendo) return;
    if (respondiendo.current) {
      const t = setTimeout(() => setReintento((n) => n + 1), 60);
      return () => clearTimeout(t);
    }
    const texto = enEspera.current.shift() as string;
    void enviarEnEspera.current(texto, false, false);
  }, [enEsperaVersion, ocupado, boxy.escribiendo, reintento]);

  const handleSkip = async () => {
    if (!preguntaActiva?.optional || confirmacion) return;
    await submitAnswer("", true);
  };

  const confirmarYSolicitar = async (resultado: Cotizacion) => {
    if (enviando.current || resultado.id !== cotizacion?.id || ocupado || correccion || advertencia) return;
    const revision = version.current;
    enviando.current = true;
    setConfirmando(true);

    const creacion = await crearEnvio({
      cotizacionCodigo: resultado.id,
      origenLat: resultado.origen.localidad?.lat ?? null,
      origenLng: resultado.origen.localidad?.lng ?? null,
      destinoLat: resultado.destino.localidad?.lat ?? null,
      destinoLng: resultado.destino.localidad?.lng ?? null,
      slaMin: SLA_ENVIO_MIN,
    });
    if (revision !== version.current) return;
    const envio = creacion.exito ? creacion.envio : null;

    if (!envio?.codigo) {
      setConfirmando(false);
      enviando.current = false;
      if (!creacion.exito) await boxy.escribir(creacion.error);
      return;
    }

    solicitoEnvio.current = true;
    setConfirmando(false);
    navigation.navigate("Pago", {
      ...(route?.params?.cuponCodigo ? { cuponCodigo: route.params.cuponCodigo } : {}),
      envioCodigo: envio.codigo,
      monto: envio.precio,
      moneda: envio.moneda,
      seguimiento: {
        envioCodigo: envio.codigo,
        origen: resultado.origen.textoNormalizado,
        destino: resultado.destino.textoNormalizado,
        producto: resultado.carga.descripcion,
        vehiculo: resultado.vehiculo.nombre,
        precio: envio.precio ?? resultado.precio,
        referencia: envio.codigo,
      },
    });
  };

  const resetChat = () => {
    version.current++;
    limpiarPendientes();
    setAdvertencia("");
    setZonas({});
    setSaltados([]);
    setPesoUnitario(undefined);
    setTurno(0);
    boxy.reiniciar();
    enEspera.current = [];
    setCurrentStep(0);
    setInputValue("");
    setEnvioData(INITIAL_DATA);
    setCotizacion(null);
    setCargando(false);
    void boxy.escribir(CHAT_STEPS[0].question);
  };

  const reiniciarAlVolver = useRef(resetChat);
  useEffect(() => { reiniciarAlVolver.current = resetChat; });
  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      if (solicitoEnvio.current) {
        solicitoEnvio.current = false;
        enviando.current = false;
        reiniciarAlVolver.current();
      }
    });
    return unsubscribe;
  }, [navigation]);

  const isComposerDisabled = ocupado;
  const isSendDisabled =
    isComposerDisabled ||
    (!inputValue.trim() && (confirmacion !== null || !!advertencia || !preguntaActiva?.optional));

  return (
    <SafeAreaView style={tema.estilo(styles.safeArea)}>
      <EvitarTeclado
        style={tema.estilo(styles.keyboardAvoiding)}
      >
        <View style={tema.estilo(styles.container)}>
          <View style={tema.estilo([styles.content, angosto && styles.contentAngosto])}>
            <Hilo ultimo={boxy.mensajes[boxy.mensajes.length - 1]?.id} contentContainerStyle={styles.messagesContent}>
              {boxy.mensajes.map((mensaje) => (
                <MensajeChat
                  key={mensaje.id}
                  mensaje={mensaje}
                  opacidadPensando={opacidadPensando}
                  confirmando={confirmando}
                  onConfirmar={(r) => void confirmarYSolicitar(r)}
                  puedeCorregir={!ocupado}
                  onCorregir={empezarCorreccion}
                  reemplazada={Boolean(mensaje.result) && (Boolean(correccion) || mensaje.result?.id !== cotizacion?.id)}
                />
              ))}
            </Hilo>
          </View>

          <ComposerBoxy
            pregunta={preguntaActiva}
            revision={final || Boolean(advertencia) || Boolean(propuesta)}
            correccion={correccion}
            onCancelarCorreccion={cancelarCorreccion}
            confirmacion={confirmacion}
            texto={inputValue}
            deshabilitado={isComposerDisabled}
            envioDeshabilitado={isSendDisabled}
            onCambiarTexto={setInputValue}
            onEnter={manejarEnter}
            onEnviar={() => void handleSend()}
            onSaltear={() => void handleSkip()}
            sugerencias={sugerencias}
            onElegirSugerencia={(direccion) => void submitAnswer(direccion)}
          />
        </View>
      </EvitarTeclado>
    </SafeAreaView>
  );
}
