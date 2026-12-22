import { useTema } from "../hooks/useTema";
import React, { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  Platform,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { postularChofer } from "../services/choferesService";
import EscanerIdentidad, { ResultadoEscaneo } from "../components/EscanerIdentidad";
import TraspasoTelefono from "../components/postulacion/TraspasoTelefono";
import { urlBaseDeLaApp } from "../helpers/traspasoIdentidad";
import { listarVehiculos, VehiculoFlota } from "../services/vehiculosService";
import { DatosChofer, ErroresChofer, validarDatosChofer } from "../helpers/postulacion";
import { DISENO as D } from "../theme/diseno";
import { styles as s } from "../styles/PostulacionStyles";
import Boton from "../components/Boton";
import Transicion from "../components/Transicion";
import AsidePostulacion from "../components/postulacion/AsidePostulacion";
import ProgresoPostulacion from "../components/postulacion/ProgresoPostulacion";
import EncabezadoPaso from "../components/postulacion/EncabezadoPaso";
import PasoDatos, { RefsCampos } from "../components/postulacion/PasoDatos";
import PasoVehiculo from "../components/postulacion/PasoVehiculo";
import PasoIdentidad from "../components/postulacion/PasoIdentidad";
import PasoRevision from "../components/postulacion/PasoRevision";
import ExitoPostulacion from "../components/postulacion/ExitoPostulacion";
import ListaDocumentos, { type Borradores } from "../components/documentacion/ListaDocumentos";
import {
  cuerpoDelDocumento,
  DOCUMENTOS,
  errorDelDocumento,
  TIPOS_DOCUMENTO,
  type BorradorDocumento,
  type TipoDocumento,
} from "../helpers/documentacionChofer";
import { subirDocumento } from "../services/documentacionService";
import { ORDEN_CAMPOS, PASOS } from "../components/postulacion/pasos";
import type { RefScrollView } from "../types/refs";
import EvitarTeclado from "../components/EvitarTeclado";
import { CIERRE_TECLADO } from "../constants/teclado";

const ULTIMO_PASO = PASOS.length - 1;

type Navegacion = {
  replace: (pantalla: "Chofer") => void;
  navigate: (pantalla: "Home", datos: undefined, opciones: { pop: boolean }) => void;
};

const PASO_DOCUMENTOS = 2;
const PASO_IDENTIDAD = 3;

function anioDeLaCedula(borradores: Borradores): number | null {
  const anio = Number(borradores.cedula?.anio);
  return Number.isInteger(anio) && anio > 0 ? anio : null;
}

/** Documentos que todavía tienen un problema, en el orden de la lista. */
function documentosConProblemas(borradores: Borradores, vehiculoId: string | null) {
  const ctx = { vehiculoId, anioVehiculo: anioDeLaCedula(borradores) };
  return TIPOS_DOCUMENTO.map((t) => [t, errorDelDocumento(t, borradores[t] ?? {}, ctx)] as const).filter(([, e]) => e);
}

/** El primer paso con algo sin completar antes de enviar, con su error. */
function pasoIncompleto(
  datos: DatosChofer, vehiculoId: string | null, borradores: Borradores, escaneo: ResultadoEscaneo | null,
): { paso: number; errores: ErroresChofer } | null {
  const e = validarDatosChofer(datos);
  if (Object.keys(e).length) return { paso: 0, errores: e };
  if (!vehiculoId) return { paso: 1, errores: { vehiculoId: "Elegí un vehículo." } };
  if (documentosConProblemas(borradores, vehiculoId).length) {
    return { paso: PASO_DOCUMENTOS, errores: { documentacion: "Completá tu documentación." } };
  }
  if (!escaneo) return { paso: PASO_IDENTIDAD, errores: { identidad: "Completá la verificación de identidad." } };
  return null;
}

/** Sube los seis documentos en orden (la cédula antes que la VTV) y devuelve los que no se pudieron subir. */
async function subirDocumentacion(borradores: Borradores, alAvanzar: (i: number) => boolean): Promise<string[] | null> {
  const sinSubir: string[] = [];
  for (const [i, tipo] of TIPOS_DOCUMENTO.entries()) {
    if (!alAvanzar(i)) return null;
    const subido = await subirDocumento(tipo, cuerpoDelDocumento(tipo, borradores[tipo] ?? {})).catch(() => null);
    if (!subido?.exito) sinSubir.push(DOCUMENTOS[tipo].nombre);
  }
  return sinSubir;
}

function erroresDelPaso(
  paso: number, datos: DatosChofer, vehiculoId: string | null, escaneo: ResultadoEscaneo | null, borradores: Borradores,
): ErroresChofer {
  if (paso === 0) return validarDatosChofer(datos);
  if (paso === 1 && !vehiculoId) return { vehiculoId: "Elegí un vehículo para continuar." };
  if (paso === PASO_DOCUMENTOS) {
    const faltan = documentosConProblemas(borradores, vehiculoId);
    if (faltan.length === 1) return { documentacion: "Completá el documento que falta para continuar." };
    if (faltan.length) return { documentacion: `Completá los ${faltan.length} documentos que faltan para continuar.` };
  }
  if (paso === PASO_IDENTIDAD && !escaneo) return { identidad: "Completá el escaneo de DNI y la selfie para continuar." };
  return {};
}

function accionPrincipal(paso: number, enviando: boolean) {
  const ultimo = paso === ULTIMO_PASO;
  const accion = ultimo ? "Enviar postulación" : "Continuar";
  return {
    texto: enviando ? "Enviando postulación…" : accion,
    icono: ultimo ? "send" : "chevron",
  } as const;
}

export default function TrabajaConNosotrosScreen({ navigation }: { navigation: Navegacion }) {
  const tema = useTema();
  const { width } = useWindowDimensions();
  const ancho = width >= 1200;
  const columnas = width >= 768;
  const [datos, setDatos] = useState<DatosChofer>({
    nombreCompleto: "",
    email: "",
    telefono: "",
    domicilio: "",
    dni: "",
  });
  const [paso, setPaso] = useState(0);
  const [errores, setErrores] = useState<ErroresChofer>({});
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [flota, setFlota] = useState<VehiculoFlota[]>([]);
  const [cargandoFlota, setCargandoFlota] = useState(true);
  const [vehiculoId, setVehiculoId] = useState<string | null>(null);
  const [mostrarEscaner, setMostrarEscaner] = useState(false);
  const [mostrarTraspaso, setMostrarTraspaso] = useState(false);
  const [desdeTelefono, setDesdeTelefono] = useState(false);
  const [escaneo, setEscaneo] = useState<ResultadoEscaneo | null>(null);
  const [borradores, setBorradores] = useState<Borradores>({});
  const [docAbierto, setDocAbierto] = useState<TipoDocumento | null>("licencia");
  const [erroresDoc, setErroresDoc] = useState<Partial<Record<TipoDocumento, string | null>>>({});
  const [progresoDocs, setProgresoDocs] = useState("");
  const bloqueo = useRef(false);
  const vivo = useRef(true);
  const scroll = useRef<RefScrollView>(null);
  const inputs: RefsCampos = useRef({});
  const encabezado = useRef<Text>(null);

  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
    };
  }, []);

  useEffect(() => {
    if (!cargandoFlota) return;
    let activo = true;
    void listarVehiculos().then(
      lista => { if (activo) setFlota(lista); },
      () => { if (activo) setFlota([]); },
    ).finally(() => { if (activo) setCargandoFlota(false); });
    return () => { activo = false; };
  }, [cargandoFlota]);

  const cambiarPaso = (nuevo: number) => {
    Keyboard.dismiss();
    setError("");
    setPaso(nuevo);
    scroll.current?.scrollTo({ y: 0, animated: false });
    if (Platform.OS === "web")
      requestAnimationFrame(() => {
        const titulo = encabezado.current;
        if (titulo && "focus" in titulo && typeof titulo.focus === "function") titulo.focus();
      });
  };

  const actualizar = (clave: keyof DatosChofer, valor: string) => {
    setDatos((prev) => ({ ...prev, [clave]: valor }));
    setErrores((prev) => ({ ...prev, [clave]: undefined }));
    setError("");
    if (clave === "nombreCompleto" || clave === "dni") setEscaneo(null);
  };

  const validarCampo = (clave: keyof DatosChofer) =>
    setErrores((prev) => ({ ...prev, [clave]: validarDatosChofer(datos)[clave] }));

  const validarPaso = () => {
    const e = erroresDelPaso(paso, datos, vehiculoId, escaneo, borradores);
    setErrores(e);
    if (paso === PASO_DOCUMENTOS && e.documentacion) {
      const faltan = documentosConProblemas(borradores, vehiculoId);
      setErroresDoc(Object.fromEntries(faltan));
      setDocAbierto(faltan[0][0]);
      return false;
    }
    const primera =
      ORDEN_CAMPOS.find((clave) => e[clave]) ??
      (Object.keys(e)[0] as keyof DatosChofer | undefined);
    if (primera) {
      inputs.current[primera]?.focus();
      return false;
    }
    return true;
  };

  const avanzar = () => {
    if (validarPaso()) cambiarPaso(paso + 1);
  };

  const enviar = async () => {
    if (bloqueo.current || exito) return;
    const incompleto = pasoIncompleto(datos, vehiculoId, borradores, escaneo);
    if (incompleto || !vehiculoId || !escaneo) {
      if (incompleto) {
        setErrores(incompleto.errores);
        cambiarPaso(incompleto.paso);
      }
      return;
    }
    bloqueo.current = true;
    setEnviando(true);
    setError("");
    try {
      const r = await postularChofer({
        ...datos,
        vehiculoId,
        escaneoFacialOk: true,
        dniEscaneado: escaneo.dniEscaneado,
        selfieBase64: escaneo.selfieBase64,
        dniFrenteBase64: escaneo.dniFrenteBase64,
        livenessOk: escaneo.livenessOk,
      });
      if (!vivo.current) return;
      if (!r.exito) {
        setError(r.error);
        return;
      }
      // Ya es chofer: se sube cada documento. Si alguno falla, lo completa desde Mi documentación.
      const sinSubir = await subirDocumentacion(borradores, (i) => {
        if (vivo.current) setProgresoDocs(`Subiendo tu documentación (${i + 1} de ${TIPOS_DOCUMENTO.length})…`);
        return vivo.current;
      });
      if (!sinSubir || !vivo.current) return;
      setProgresoDocs("");
      setExito(sinSubir.length
        ? `${r.mensaje} No pudimos subir: ${sinSubir.join(", ")}. Cargalo desde Mi documentación para empezar a recibir envíos.`
        : `${r.mensaje} El equipo va a revisar tu documentación.`);
      scroll.current?.scrollTo({ y: 0, animated: false });
    } catch {
      if (vivo.current)
        setError("No pudimos enviar la postulación. Tus datos siguen acá; volvé a intentar.");
    } finally {
      bloqueo.current = false;
      if (vivo.current) setEnviando(false);
    }
  };

  const principal = accionPrincipal(paso, enviando);

  return (
    <EvitarTeclado style={tema.estilo(s.root)}>
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={CIERRE_TECLADO}
        contentContainerStyle={[s.scroll, width < 600 && { padding: 16, paddingBottom: 32 }]}
      >
        <View style={tema.estilo(s.layout)}>
          <View style={tema.estilo(s.intro)}>
            <Text style={tema.estilo(s.eyebrow)}>MOVÉ TU FUTURO CON LOGITRAK</Text>
            <Text
              accessibilityRole="header"
              style={tema.estilo([s.title, width < 600 && { fontSize: 28, lineHeight: 36 }])}
            >
              Tu próximo viaje{ancho ? "\n" : " "}empieza acá
              <Text style={tema.estilo({ color: D.amarillo })}>.</Text>
            </Text>
            <Text style={tema.estilo(s.description)}>
              Sumate a nuestra red de choferes. Completá tu perfil y preparate
              para salir a la ruta.
            </Text>
          </View>
          <View style={tema.estilo([s.columns, !ancho && { flexDirection: "column" }])}>
            {ancho && <AsidePostulacion paso={paso} />}
            <View style={tema.estilo([s.card, width < 600 && { padding: 20 }])}>
              {exito ? (
                <ExitoPostulacion
                  mensaje={exito}
                  onIrAlPanel={() => navigation.replace("Chofer")}
                />
              ) : (
                <>
                  <ProgresoPostulacion
                    paso={paso}
                    enviando={enviando}
                    onCambiarPaso={cambiarPaso}
                  />
                  <Transicion cambio={paso}>
                    <EncabezadoPaso ref={encabezado} paso={paso} />
                    {paso === 0 && (
                      <PasoDatos
                        datos={datos}
                        errores={errores}
                        columnas={columnas}
                        inputs={inputs}
                        onCambiar={actualizar}
                        onValidarCampo={validarCampo}
                        onTerminar={avanzar}
                      />
                    )}
                    {paso === 1 && (
                      <PasoVehiculo
                        flota={flota}
                        cargando={cargandoFlota}
                        vehiculoId={vehiculoId}
                        columnas={columnas}
                        error={errores.vehiculoId}
                        onReintentar={() => setCargandoFlota(true)}
                        onElegir={(id) => {
                          setVehiculoId(id);
                          setErrores({});
                        }}
                      />
                    )}
                    {paso === PASO_DOCUMENTOS && (
                      <View style={tema.estilo({ gap: 12 })}>
                        <ListaDocumentos
                          borradores={borradores}
                          abierto={docAbierto}
                          vehiculoId={vehiculoId}
                          anioVehiculo={anioDeLaCedula(borradores)}
                          errores={erroresDoc}
                          estado={(tipo) => {
                            const problema = errorDelDocumento(tipo, borradores[tipo] ?? {}, {
                              vehiculoId, anioVehiculo: anioDeLaCedula(borradores),
                            });
                            return problema
                              ? { texto: "Falta completar", color: tema.color(D.secundario), listo: false }
                              : { texto: "Listo", color: tema.color("#8FE2B4"), listo: true };
                          }}
                          onAbrir={setDocAbierto}
                          onCambiar={(tipo, cambios: Partial<BorradorDocumento>) => {
                            setBorradores((b) => ({ ...b, [tipo]: { ...b[tipo], ...cambios } }));
                            setErroresDoc((e) => ({ ...e, [tipo]: null }));
                            setErrores({});
                          }}
                        />
                        {!!errores.documentacion && (
                          <Text accessibilityRole="alert" style={tema.estilo(s.error)}>{errores.documentacion}</Text>
                        )}
                      </View>
                    )}
                    {paso === PASO_IDENTIDAD && (
                      <PasoIdentidad
                        escaneo={escaneo}
                        error={errores.identidad}
                        desdeTelefono={desdeTelefono}
                        onEscanear={() => setMostrarEscaner(true)}
                        onUsarTelefono={() => setMostrarTraspaso(true)}
                      />
                    )}
                    {paso === ULTIMO_PASO && (
                      <PasoRevision
                        datos={datos}
                        vehiculo={flota.find((v) => v.id === vehiculoId)}
                        escaneo={escaneo}
                        documentosListos={TIPOS_DOCUMENTO.length - documentosConProblemas(borradores, vehiculoId).length}
                        enviando={enviando}
                        onEditar={cambiarPaso}
                      />
                    )}
                  </Transicion>
                  {!!progresoDocs && (
                    <Text accessibilityLiveRegion="polite" style={tema.estilo(s.description)}>{progresoDocs}</Text>
                  )}
                  {!!error && (
                    <Transicion cambio={error}>
                      <Text accessibilityRole="alert" style={tema.estilo(s.errorBox)}>
                        {error}
                      </Text>
                    </Transicion>
                  )}
                  <View style={tema.estilo([s.actions, width < 600 && s.vertical])}>
                    <Boton
                      texto={paso === 0 ? "Volver al panel" : "Anterior"}
                      secundario
                      disabled={enviando}
                      onPress={() =>
                        paso === 0 ? navigation.navigate("Home", undefined, { pop: true }) : cambiarPaso(paso - 1)
                      }
                    />
                    <Boton
                      texto={principal.texto}
                      icono={principal.icono}
                      ocupado={enviando}
                      onPress={() => (paso === ULTIMO_PASO ? void enviar() : avanzar())}
                    />
                  </View>
                </>
              )}
            </View>
          </View>
        </View>
      </ScrollView>
      <EscanerIdentidad
        visible={mostrarEscaner}
        nombreCompleto={datos.nombreCompleto}
        dni={datos.dni}
        onCancelar={() => setMostrarEscaner(false)}
        onCompletar={(r) => {
          setDesdeTelefono(false);
          setEscaneo(r);
          setMostrarEscaner(false);
          setErrores({});
        }}
      />
      {Platform.OS === "web" && typeof window !== "undefined" ? (
        <TraspasoTelefono
          visible={mostrarTraspaso}
          nombreCompleto={datos.nombreCompleto}
          dni={datos.dni}
          urlBase={urlBaseDeLaApp(window.location)}
          onCancelar={() => setMostrarTraspaso(false)}
          onCompletar={(r) => {
            setDesdeTelefono(true);
            setEscaneo(r);
            setMostrarTraspaso(false);
            setErrores({});
          }}
        />
      ) : null}
    </EvitarTeclado>
  );
}
