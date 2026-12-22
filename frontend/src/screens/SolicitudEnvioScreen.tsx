import { useTema } from "../hooks/useTema";
import React, { useEffect, useRef, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { styles } from "../styles/SolicitudEnvioStyles";
import {
  analizarDireccion,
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
  ChatStep,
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
import BotonNuevaCotizacion from "../components/boxy/BotonNuevaCotizacion";
import EvitarTeclado from "../components/EvitarTeclado";

export default function SolicitudEnvioScreen({ navigation, route }: any) {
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

  const currentQuestion: ChatStep | undefined = CHAT_STEPS[currentStep];
  const preguntaActiva: ChatStep | undefined = correccion ? pasoDelCampo(correccion) : currentQuestion;
  const ocupado = boxy.pensando || boxy.escribiendo || cargando || confirmando;

  useEffect(() => {
    if (iniciado.current) return;
    iniciado.current = true;
    void boxy.escribir(CHAT_STEPS[0].question);
  }, [boxy.escribir]);

  const procesarEnvio = async (data: EnvioData) => {
    const pensandoId = boxy.agregarPensando();
    setCargando(true);
    setCotizacion(null);
    let resultado;
    try {
      resultado = await cotizarYGuardar(data);
    } finally {
      boxy.quitarPensando(pensandoId);
      setCargando(false);
    }
    if (resultado.cotizacion) setCotizacion(resultado.cotizacion);
    await boxy.escribir(
      resultado.texto,
      resultado.cotizacion ? "result" : "normal",
      resultado.cotizacion,
    );
  };

  const avanzarChat = async (nextData: EnvioData, stepIndex: number, prefacio?: string) => {
    if (stepIndex < CHAT_STEPS.length - 1) {
      const nextStep = stepIndex + 1;
      const pensandoId = boxy.agregarPensando();
      setCurrentStep(nextStep);
      await boxy.esperar(650);
      boxy.quitarPensando(pensandoId);
      const pregunta = CHAT_STEPS[nextStep].question;
      await boxy.escribir(prefacio ? `${prefacio}\n\n${pregunta}` : pregunta);
      return;
    }

    setCurrentStep(CHAT_STEPS.length);
    if (prefacio) await boxy.escribir(prefacio);
    await procesarEnvio(nextData);
  };

  const commitRespuesta = async (
    field: CampoEnvio,
    valor: string,
    stepIndex: number,
    prefacio?: string,
  ) => {
    const nextData = { ...envioData, [field]: valor };
    setEnvioData(nextData);
    await avanzarChat(nextData, stepIndex, prefacio);
  };

  // Corregir un dato no reinicia la charla: si ya había cotización (o la
  // cotización falló), recotiza con el dato nuevo; si no, sigue con la pregunta
  // en la que estaba.
  const aplicarCorreccion = async (field: CampoEnvio, valor: string, reconocimiento?: string) => {
    const nextData = { ...envioData, [field]: valor };
    setEnvioData(nextData);
    setCorreccion(null);
    const prefacio = reconocimiento ? `${reconocimiento} ` : "";
    if (currentStep >= CHAT_STEPS.length) {
      await boxy.escribir(`${prefacio}Recalculo la cotización con el dato corregido.`);
      await procesarEnvio(nextData);
      return;
    }
    await responderBot(`${prefacio}Corregido. Sigo donde estábamos: ${currentQuestion?.question ?? ""}`.trim());
  };

  const guardarRespuesta = async (field: CampoEnvio, valor: string, mensajeId: string, prefacio?: string) => {
    boxy.marcarRespuesta(mensajeId, field);
    if (correccion) {
      await aplicarCorreccion(field, valor, prefacio);
      return;
    }
    await commitRespuesta(field, valor, currentStep, prefacio);
  };

  const empezarCorreccion = (campo: CampoEnvio) => {
    if (ocupado) return;
    setCorreccion(campo);
    setConfirmacion(null);
    setSugerencias([]);
    setInputValue(envioData[campo]);
  };

  const cancelarCorreccion = () => {
    setCorreccion(null);
    setConfirmacion(null);
    setSugerencias([]);
    setInputValue("");
  };

  const responderBot = async (texto: string, msDeAnalisis = 550) => {
    const pensandoId = boxy.agregarPensando();
    await boxy.esperar(msDeAnalisis);
    boxy.quitarPensando(pensandoId);
    await boxy.escribir(texto);
  };

  const respondiendo = useRef(false);
  const submitAnswer = async (value: string, skipped = false, limpiarCampo = true) => {
    if (respondiendo.current || ocupado) return;
    respondiendo.current = true;
    try {
      await procesarRespuesta(value, skipped, limpiarCampo);
    } finally {
      respondiendo.current = false;
    }
  };

  const procesarRespuesta = async (value: string, skipped = false, limpiarCampo = true) => {
    const pregunta = preguntaActiva;
    if (!pregunta || boxy.pensando || boxy.escribiendo || cargando) return;

    const cleanValue = value.trim();
    if (!cleanValue && !pregunta.optional) return;

    // Una respuesta que estaba en espera ya salió del campo: no se borra lo que
    // se esté escribiendo ahora para la pregunta siguiente.
    if (limpiarCampo) setInputValue("");
    setSugerencias([]);
    const mensajeId = boxy.agregarDelUsuario(skipped ? "Prefiero no indicarlo" : cleanValue);

    if (confirmacion) {
      if (skipped || esAfirmacion(cleanValue)) {
        const pendiente = confirmacion;
        setConfirmacion(null);
        await guardarRespuesta(
          pendiente.field,
          pendiente.valorNormalizado,
          pendiente.mensajeId ?? mensajeId,
          "Confirmado, sigo con eso.",
        );
        return;
      }
      if (esNegacion(cleanValue)) {
        setConfirmacion(null);
        await responderBot(`Sin problema, descartado. ${pregunta.question}`);
        return;
      }
      setConfirmacion(null);
    }

    if (skipped) {
      await guardarRespuesta(pregunta.field, "", mensajeId);
      return;
    }

    const interpretacion = interpretarRespuesta(
      pregunta.field,
      cleanValue,
      contextoDeConversacion(envioData),
    );

    if (interpretacion.resultado === "rechazado") {
      await responderBot(interpretacion.mensajeBot);
      setSugerencias(interpretacion.sugerencias ?? []);
      return;
    }

    // Al corregir el retiro, el destino ya está cargado: tampoco pueden coincidir.
    if (
      pregunta.field === "origen" &&
      envioData.destino &&
      esMismaDireccion(analizarDireccion(cleanValue), analizarDireccion(envioData.destino))
    ) {
      await responderBot("El retiro que me pasaste es el mismo punto que la entrega. Necesito una dirección de retiro distinta.");
      return;
    }

    if (interpretacion.resultado === "confirmar") {
      setConfirmacion({
        field: pregunta.field,
        valorNormalizado: interpretacion.valorNormalizado,
        mensajeId,
      });
      await responderBot(interpretacion.mensajeBot);
      return;
    }

    await guardarRespuesta(
      pregunta.field,
      interpretacion.valorNormalizado,
      mensajeId,
      interpretacion.reconocimiento,
    );
  };

  const handleSend = async () => {
    if (!preguntaActiva) return;
    const cleanValue = inputValue.trim();
    if (!cleanValue && preguntaActiva.optional && !confirmacion) {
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
    if (enviando.current) return;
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
    boxy.reiniciar();
    enEspera.current = [];
    setCurrentStep(0);
    setInputValue("");
    setEnvioData(INITIAL_DATA);
    setConfirmacion(null);
    setCotizacion(null);
    setCargando(false);
    setSugerencias([]);
    setCorreccion(null);
    void boxy.escribir(CHAT_STEPS[0].question);
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      if (solicitoEnvio.current) {
        solicitoEnvio.current = false;
        enviando.current = false;
        resetChat();
      }
    });
    return unsubscribe;
  }, [navigation]);

  const isComposerDisabled = boxy.pensando || boxy.escribiendo || cargando || !preguntaActiva;
  const isSendDisabled =
    isComposerDisabled ||
    (!inputValue.trim() && (confirmacion !== null || !preguntaActiva?.optional));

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
                  reemplazada={Boolean(mensaje.result) && mensaje.result?.id !== cotizacion?.id}
                />
              ))}
            </Hilo>
          </View>

          {cotizacion && !correccion ? (
            <BotonNuevaCotizacion onPress={resetChat} />
          ) : (
            <ComposerBoxy
              pregunta={preguntaActiva}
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
          )}
        </View>
      </EvitarTeclado>
    </SafeAreaView>
  );
}
