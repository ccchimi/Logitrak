import { useTema } from "../hooks/useTema";
import React, { useEffect, useRef, useState } from "react";
import {
  ScrollView,
  useWindowDimensions,
  Modal,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  CameraView,
  scanFromURLAsync,
  type BarcodeScanningResult,
} from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import FaceDetection from "@react-native-ml-kit/face-detection";
import {
  DniEscaneado,
  parsearDniPdf417,
  verificarCruce,
} from "../services/dniService";
import {
  SECUENCIA_LIVENESS,
  desdeMlKit,
  evaluarGesto,
} from "../services/livenessService";

import { useMovimientoReducido } from "../hooks/useMovimientoReducido";

import { SafeAreaView } from "react-native-safe-area-context";
import { DISENO as D, FORMA, RADIOS } from "../theme/diseno";
import Boton from "./Boton";
import PermisoCamara from "./postulacion/PermisoCamara";
import { ProgresoIdentidad, Vencimiento } from "./postulacion/GuiaIdentidad";

export interface ResultadoEscaneo {
  dniEscaneado: string;
  datos: DniEscaneado;
  selfieBase64: string | null;
  dniFrenteBase64: string | null;
  livenessOk: boolean;
}

interface Props {
  visible: boolean;
  expiraEn?: string;
  nombreCompleto: string;
  dni: string;
  onCancelar: () => void;
  onCompletar: (resultado: ResultadoEscaneo) => void;
}

type Fase = "dni" | "dniFrente" | "liveness";

export default function EscanerIdentidad(props: Props) {
  const reducido = useMovimientoReducido();
  const { estilo } = useTema();
  if (!props.visible) return null;
  return (
    <Modal supportedOrientations={["portrait", "portrait-upside-down", "landscape-left", "landscape-right"]}
          visible animationType={reducido ? "none" : "fade"} onRequestClose={props.onCancelar}>
      <SafeAreaView style={estilo(styles.fondo)}>
        <ScrollView contentContainerStyle={styles.centro}>
          <View style={estilo(styles.panel)} accessibilityViewIsModal>
            <PermisoCamara>
              <Capturas {...props} />
            </PermisoCamara>
            <Vencimiento fecha={props.expiraEn} />
            <Boton texto="Cancelar" secundario onPress={props.onCancelar} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function useCapturas({ nombreCompleto, dni, onCompletar }: Props) {
  const [lista, setLista] = useState(false);
  const [reintento, setReintento] = useState(0);
  const [fallo, setFallo] = useState(false);
  const [demora, setDemora] = useState(false);
  const capturando = useRef(false);
  const vivo = useRef(true);
  useEffect(() => {
    vivo.current = true;
    return () => { vivo.current = false; };
  }, []);
  const [fase, setFase] = useState<Fase>("dni");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [datos, setDatos] = useState<DniEscaneado | null>(null);
  const [gestoIdx, setGestoIdx] = useState(0);

  const camRef = useRef<CameraView>(null);
  const selfieRef = useRef<string | null>(null);
  const dniFrenteRef = useRef<string | null>(null);
  const lockRef = useRef(false);

  useEffect(() => {
    if (fallo || (lista && fase !== "dni")) return;
    const timer = setTimeout(() => setDemora(true), 12000);
    return () => clearTimeout(timer);
  }, [lista, fase, fallo, reintento]);

  const manejarCodigo = ({ data }: BarcodeScanningResult) => {
    if (lockRef.current || fase !== "dni") return;
    lockRef.current = true;
    procesarCodigo(data);
  };

  const procesarCodigo = (data: string) => {
    const parsed = parsearDniPdf417(data);
    if (!parsed) {
      setError(
        "Ese código no parece ser el del dorso de un DNI. Apuntá al código de barras grande (PDF417).",
      );
      lockRef.current = false;
      return;
    }

    const cruce = verificarCruce(parsed, { nombreCompleto, dni });
    if (!cruce.ok) {
      setError(
        cruce.problemas[0] ??
          "Los datos del DNI no coinciden con los que ingresaste.",
      );
      lockRef.current = false;
      return;
    }

    setDatos(parsed);
    setError(null);
    setFase("dniFrente");
  };

  // Alternativa a la cámara en vivo: una foto del documento elegida de la galería
  // o de la computadora. El código del dorso se lee igual que con la cámara.
  const elegirFoto = async (conBase64: boolean) => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: conBase64 ? 0.5 : 1, base64: conBase64 });
    return r.canceled ? null : r.assets?.[0] ?? null;
  };

  const subirDorso = async () => {
    if (fase !== "dni" || capturando.current) return;
    capturando.current = true;
    setOcupado(true);
    setError(null);
    try {
      const foto = await elegirFoto(false);
      if (!foto || !vivo.current) return;
      const codigos = await scanFromURLAsync(foto.uri, ["pdf417"]);
      if (!vivo.current) return;
      const codigo = codigos.find((c) => c.data)?.data;
      if (!codigo) {
        setError("No encontramos el código de barras en esa foto. Subí una foto nítida del dorso completo, sin reflejos ni recortes.");
        return;
      }
      if (lockRef.current) return;
      lockRef.current = true;
      procesarCodigo(codigo);
    } catch {
      if (vivo.current) setError("No pudimos leer esa foto. Probá con otra imagen del dorso del DNI.");
    } finally {
      capturando.current = false;
      if (vivo.current) setOcupado(false);
    }
  };

  const pasarASelfie = (base64: string) => {
    dniFrenteRef.current = base64;
    setLista(false);
    setDemora(false);
    setGestoIdx(0);
    setFase("liveness");
  };

  const subirFrente = async () => {
    if (fase !== "dniFrente" || capturando.current) return;
    capturando.current = true;
    setOcupado(true);
    setError(null);
    try {
      const foto = await elegirFoto(true);
      if (!foto || !vivo.current) return;
      if (!foto.base64) {
        setError("No pudimos procesar esa foto. Probá con otra imagen del frente del DNI.");
        return;
      }
      pasarASelfie(foto.base64);
    } catch {
      if (vivo.current) setError("No pudimos abrir esa foto. Probá con otra imagen del frente del DNI.");
    } finally {
      capturando.current = false;
      if (vivo.current) setOcupado(false);
    }
  };

  const finalizar = (livenessOk: boolean) => {
    const d = datos;
    if (!d || !vivo.current) return;
    onCompletar({
      dniEscaneado: d.raw,
      datos: d,
      selfieBase64: selfieRef.current,
      dniFrenteBase64: dniFrenteRef.current,
      livenessOk,
    });
  };

  const capturarFrente = async () => {
    if (fase !== "dniFrente" || !lista || capturando.current) return;
    capturando.current = true;
    setOcupado(true);
    setError(null);
    try {
      const foto = await camRef.current?.takePictureAsync({
        base64: true,
        quality: 0.5,
      });
      if (!vivo.current) return;
      if (!foto?.base64) {
        setError("No pudimos procesar la foto. Enfocá todo el frente del DNI y repetí la captura.");
        return;
      }
      pasarASelfie(foto.base64);
    } catch {
      setError("No pudimos tomar la foto. Mantené la cámara quieta y volvé a intentar.");
    } finally {
      capturando.current = false;
      setOcupado(false);
    }
  };

  const capturarGesto = async () => {
    if (fase !== "liveness" || !lista || capturando.current) return;
    capturando.current = true;
    setOcupado(true);
    try {
      await evaluarCaptura();
    } finally {
      capturando.current = false;
      setOcupado(false);
    }
  };

  const evaluarCaptura = async () => {
    setError(null);

    let foto;
    try {
      foto = await camRef.current?.takePictureAsync({
        base64: true,
        quality: 0.5,
      });
    } catch {
      setError("No pudimos tomar la foto. Mantené la cámara quieta y volvé a intentar.");
      return;
    }
    if (!vivo.current) return;
    if (!foto?.base64) {
      setError("No pudimos tomar la foto. Mantené la cámara quieta y volvé a intentar.");
      return;
    }

    if (gestoIdx === 0) selfieRef.current = foto.base64;

    let resultado;
    try {
      const caras = await FaceDetection.detect(foto.uri, {
        classificationMode: "all",
        performanceMode: "accurate",
      });
      resultado = evaluarGesto(
        SECUENCIA_LIVENESS[gestoIdx].gesto,
        desdeMlKit(caras.map(({ smilingProbability, rotationY, leftEyeOpenProbability, rightEyeOpenProbability }) =>
          ({ smilingProbability, rotationY, leftEyeOpenProbability, rightEyeOpenProbability }))),
      );
    } catch {
      finalizar(false);
      return;
    }

    if (!resultado.ok) {
      setError(resultado.motivo ?? "No pude validar el gesto. Probá de nuevo.");
      return;
    }

    if (gestoIdx >= SECUENCIA_LIVENESS.length - 1) {
      finalizar(true);
    } else {
      setGestoIdx(gestoIdx + 1);
    }
  };

  const reintentar = () => {
    setFallo(false);
    setDemora(false);
    setError(null);
    setReintento(n => n + 1);
  };
  return {
    fase, gestoIdx, error, lista, demora, fallo, ocupado, camRef, reintento, reintentar,
    manejarCodigo, capturarFrente, capturarGesto, subirDorso, subirFrente,
    alIniciar: () => { setLista(true); setDemora(false); },
    alFallar: () => { setLista(false); setFallo(true); },
  };
}

const pasos = { dni: 1, dniFrente: 2, liveness: 3 };

function Capturas(props: Props) {
  const { height, width, fontScale } = useWindowDimensions();
  const captura = useCapturas(props);
  const { fase, lista, demora, fallo, camRef, reintento, reintentar, manejarCodigo, alIniciar, alFallar } = captura;
  const selfie = fase === "liveness";
  const lectura = fase === "dni";
  const horizontal = width > height && width >= 620 && fontScale <= 1.4;
  const alto = Math.min(420, Math.max(180, height * (horizontal ? 0.65 : 0.44)));
  return (
    <>
      <ProgresoIdentidad paso={pasos[fase]} />
      <View style={[styles.grupo, horizontal && styles.horizontal]}>
        {!fallo && (
          <View style={[styles.visor, { height: alto }, horizontal && styles.columna]}>
            <CameraView
              accessibilityLabel="Cámara de verificación"
              key={String(selfie) + reintento}
              ref={camRef}
              style={StyleSheet.absoluteFill}
              facing={selfie ? "front" : "back"}
              onCameraReady={alIniciar}
              onMountError={alFallar}
              barcodeScannerSettings={lectura ? { barcodeTypes: ["pdf417"] } : undefined}
              onBarcodeScanned={lectura ? manejarCodigo : undefined}
            />
            <View style={styles.overlay} pointerEvents="none">
              <View style={[styles.marco, selfie && styles.rostro, lectura && styles.codigo]} />
            </View>
          </View>
        )}
        <View style={[styles.grupo, horizontal && styles.columna]}>
          {fallo || (!lista && demora) ? (
            <CamaraCaida captura={captura} onReintentar={reintentar} />
          ) : (
            <Instrucciones captura={captura} />
          )}
        </View>
      </View>
    </>
  );
}

function CamaraCaida({ captura, onReintentar }: { captura: ReturnType<typeof useCapturas>; onReintentar: () => void }) {
  const { colores } = useTema();
  const lectura = captura.fase === "dni";
  return (
    <>
      <Text accessibilityRole="alert" style={[styles.texto, { color: colores.error }]}>
        La cámara no está disponible. Revisá el permiso y cerrá otras aplicaciones que puedan estar usándola.
        {Platform.OS === "web" ? " Abrí el enlace en un navegador con acceso a la cámara." : ""}
      </Text>
      <Boton texto="Reintentar cámara" onPress={onReintentar} />
      {captura.fase !== "liveness" && (
        <SubirFoto lectura={lectura} ocupado={captura.ocupado}
          onPress={lectura ? captura.subirDorso : captura.subirFrente} />
      )}
      {!!captura.error && (
        <Text accessibilityRole="alert" style={[styles.texto, { color: colores.error }]}>{captura.error}</Text>
      )}
    </>
  );
}

function SubirFoto({ lectura, ocupado, onPress }: { lectura: boolean; ocupado: boolean; onPress: () => void }) {
  const { estilo } = useTema();
  return (
    <>
      <Text style={estilo(styles.ayuda)}>
        {lectura
          ? "¿La cámara no lee el código? Subí una foto nítida del dorso del DNI."
          : "También podés subir una foto del frente del DNI."}
      </Text>
      <Boton texto={lectura ? "Subir foto del dorso" : "Subir foto del frente"} icono="card"
        secundario ocupado={ocupado} onPress={onPress} />
    </>
  );
}

function Instrucciones({ captura }: { captura: ReturnType<typeof useCapturas> }) {
  const { estilo, colores } = useTema();
  const { fase, gestoIdx, lista, demora, error, ocupado, capturarGesto, capturarFrente, subirDorso, subirFrente } = captura;
  const selfie = fase === "liveness";
  const lectura = fase === "dni";
  let instruccion = SECUENCIA_LIVENESS[gestoIdx].instruccion;
  if (lectura) instruccion = "Enfocá el código de barras del dorso. La lectura es automática.";
  else if (!selfie) instruccion = "Mostrá el frente completo del DNI, con tu foto y las cuatro esquinas.";

  return (
    <>
      <Text accessibilityLiveRegion="polite" style={estilo(styles.texto)}>
        {lista ? instruccion : "Iniciando la cámara…"}
      </Text>
      {selfie && (
        <Text style={estilo(styles.ayuda)}>{Platform.OS === "web" ? "Mirá a la cámara con buena luz." : `Gesto ${gestoIdx + 1} de ${SECUENCIA_LIVENESS.length}`}</Text>
      )}
      {lectura && demora && !error && (
        <Text accessibilityLiveRegion="polite" style={estilo(styles.ayuda)}>
          Todavía no pudimos leer el código. Probá alejar un poco el DNI y evitá los reflejos.
          {Platform.OS === "web" ? " Si la lectura sigue fallando, probá desde la app móvil." : ""}
        </Text>
      )}
      {!!error && <Text accessibilityRole="alert" style={[styles.texto, { color: colores.error }]}>{error}</Text>}
      {!lectura && (
        <Boton texto={selfie ? "Capturar selfie" : "Capturar frente"} icono="camara"
          ocupado={ocupado} disabled={!lista} onPress={selfie ? capturarGesto : capturarFrente} />
      )}
      {!selfie && <SubirFoto lectura={lectura} ocupado={ocupado} onPress={lectura ? subirDorso : subirFrente} />}
    </>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: D.fondo },
  centro: { flexGrow: 1, justifyContent: "center", padding: 12 },
  panel: {
    width: "100%", maxWidth: 780, alignSelf: "center", padding: 16, gap: 14,
    backgroundColor: D.superficie, borderRadius: RADIOS.tarjeta, borderWidth: 1, borderColor: D.borde,
  },
  grupo: { gap: 12 },
  horizontal: { flexDirection: "row", alignItems: "center" },
  columna: { flex: 1 },
  visor: { overflow: "hidden", borderRadius: RADIOS.imagen, backgroundColor: D.profundo },
  overlay: { ...StyleSheet.absoluteFill, justifyContent: "center", alignItems: "center" },
  marco: { width: "88%", maxHeight: "90%", aspectRatio: 1.58, borderWidth: 3, borderColor: D.amarillo, borderRadius: RADIOS.imagen },
  codigo: { aspectRatio: 3 },
  rostro: { width: "72%", maxWidth: 250, aspectRatio: 0.8, borderRadius: FORMA.guiaFacial },
  texto: { color: D.texto, fontFamily: D.medio, fontSize: 16, lineHeight: 24 },
  ayuda: { color: D.secundario, fontFamily: "DMSans_400Regular", fontSize: 15, lineHeight: 22 },
});
