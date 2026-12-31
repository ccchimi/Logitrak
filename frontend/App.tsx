import { ConfirmarCorreo } from "./src/components/CorreoAcceso";
import { useTema } from "./src/hooks/useTema";
import React, { Suspense, lazy, useEffect, useRef, useState } from "react";

import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import MejorasWeb from "./src/components/MejorasWeb";
import { useFuentesApp } from "./src/hooks/useFuentesApp";
import { useMovimientoReducido } from "./src/hooks/useMovimientoReducido";
import Inicio from "./src/screens/Inicio";
import { codigoDeEscaneo } from "./src/helpers/traspasoIdentidad";
import { PARAMETRO_PAGINA, paginaDeUrl, type PaginaPublica } from "./src/helpers/paginasPublicas";
import { RootFlowProvider } from "./src/navigation/RootFlowContext";
import { restaurarSesion } from "./src/services/authService";

// Carga de la Web App en el celular (RNF02): la portada es lo primero que se
// ve y no necesita el resto de la app. La navegación con todas sus pantallas y
// el escaneo desde el teléfono van en paquetes aparte, que se descargan recién
// cuando hacen falta (al iniciar sesión o con una sesión guardada).
const cargarNavegacion = () => import("./src/navigation/paqueteApp");
const AppNavigator = lazy(() => cargarNavegacion().then((m) => ({ default: m.AppNavigator })));
const EscaneoEnTelefonoScreen = lazy(() =>
  cargarNavegacion().then((m) => ({ default: m.EscaneoEnTelefonoScreen })),
);
const DocumentoLegal = lazy(() => cargarNavegacion().then((m) => ({ default: m.DocumentoLegal })));
const Arrepentimiento = lazy(() => cargarNavegacion().then((m) => ({ default: m.Arrepentimiento })));

// Términos, privacidad y botón de arrepentimiento: se abren sin sesión desde
// el pie de la portada o con un link directo (?pagina=privacidad).
const enlaceCorreo = Platform.OS === "web" && typeof window !== "undefined"
  ? /^#(recuperar|verificar|cambiar)=([0-9a-f]{64})$/.exec(window.location.hash) : null;
if (enlaceCorreo) window.history.replaceState(null, "", window.location.pathname);

const PAGINA_INICIAL =
  typeof window !== "undefined" && window.location ? paginaDeUrl(window.location.search) : null;

function marcarPaginaEnUrl(pagina: PaginaPublica | null) {
  if (Platform.OS !== "web" || typeof window === "undefined" || !window.history) return;
  const url = new URL(window.location.href);
  if (pagina) url.searchParams.set(PARAMETRO_PAGINA, pagina);
  else url.searchParams.delete(PARAMETRO_PAGINA);
  window.history.replaceState(null, "", url.toString());
}

// Si la Web App se abrió desde el QR de la postulación (pendiente #3), el
// teléfono solo hace el escaneo del DNI: no hace falta iniciar sesión.
const CODIGO_ESCANEO =
  typeof window !== "undefined" && window.location ? codigoDeEscaneo(window.location.search) : null;

export default function App() {
  const tema = useTema();
  const { height } = useWindowDimensions();
  const reducido = useMovimientoReducido();

  const [mostrarApp, setMostrarApp] = useState(false);
  const [rutaInicial, setRutaInicial] = useState<string | null>(null);
  const [sesionVerificada, setSesionVerificada] = useState(false);
  const [pagina, setPagina] = useState<PaginaPublica | null>(PAGINA_INICIAL);
  const abrirPagina = (p: PaginaPublica | null) => {
    marcarPaginaEnUrl(p);
    setPagina(p);
  };
  const fuentesListas = useFuentesApp(mostrarApp || !!CODIGO_ESCANEO || pagina !== null);

  useEffect(() => {
    let activo = true;

    restaurarSesion()
      .then((usuario) => {
        if (!activo) return;
        if (usuario) {
          void import("./src/services/pushService").then((m) => m.registrarTelefono());
          setRutaInicial(usuario.rol === "chofer" ? "Chofer" : "Home");
          setMostrarApp(true);
        }
      })
      .finally(() => {
        if (activo) setSesionVerificada(true);
      });

    return () => {
      activo = false;
    };
  }, []);

  const progreso = useRef(new Animated.Value(1)).current;
  const enTransicion = useRef(false);
  useEffect(() => () => progreso.stopAnimation(), [progreso]);

  const cambiarVista = (entrar: boolean, ruta: "Registro" | null = null) => {
    if (enTransicion.current) return;
    if (entrar) void cargarNavegacion();
    const cambiar = () => {
      if (entrar) setRutaInicial(ruta);
      setMostrarApp(entrar);
    };
    if (reducido) {
      cambiar();
      return;
    }
    enTransicion.current = true;
    const mover = (toValue: number) => Animated.timing(progreso, {
      toValue,
      duration: 220,
      easing: Easing.bezier(0.77, 0, 0.175, 1),
      useNativeDriver: true,
    });
    mover(0).start(({ finished }) => {
      if (!finished) return;
      cambiar();
      mover(-1).start(() => {
        progreso.setValue(1);
        enTransicion.current = false;
      });
    });
  };
  const irAlLoginReal = () => cambiarVista(true);
  const volverAlInicio = () => cambiarVista(false);

  const cargando = (
    <View style={tema.estilo(styles.loadingContainer)}>
      <Text accessibilityRole="progressbar" accessibilityLiveRegion="polite" aria-busy style={tema.estilo(styles.loadingText)}>Cargando…</Text>
    </View>
  );

  if (CODIGO_ESCANEO && fuentesListas) {
    return (
      <SafeAreaProvider>
        <StatusBar style={tema.claro ? "dark" : "light"} />
        <MejorasWeb />
        <Suspense fallback={cargando}>
          <EscaneoEnTelefonoScreen codigo={CODIGO_ESCANEO} />
        </Suspense>
      </SafeAreaProvider>
    );
  }

  // En la web la portada no espera las fuentes: se muestra con la del sistema
  // y cambia cuando llegan (eran 13 archivos, unos 800 KiB, antes de ver algo).
  // La app con sesión sí las espera, por los íconos.
  const esperaFuentes = !fuentesListas && (mostrarApp || Platform.OS !== "web");
  if (esperaFuentes || !sesionVerificada) return cargando;

  if (enlaceCorreo) return (
    <SafeAreaProvider>
      <View style={tema.estilo(styles.root)}>
        <ConfirmarCorreo tipo={enlaceCorreo[1]} token={enlaceCorreo[2]} />
      </View>
    </SafeAreaProvider>
  );

  let paginaPublica: React.ReactNode = null;
  if (pagina && !mostrarApp) {
    paginaPublica = (
      <Suspense fallback={cargando}>
        {pagina === "arrepentimiento" ? (
          <Arrepentimiento alVolver={() => abrirPagina(null)} />
        ) : (
          <DocumentoLegal
            documento={pagina}
            alVolver={() => abrirPagina(null)}
            alIniciarSesion={() => {
              abrirPagina(null);
              irAlLoginReal();
            }}
          />
        )}
      </Suspense>
    );
  }

  return (
    <SafeAreaProvider>
      <View testID="logitrak-root" style={tema.estilo(styles.root)}>
        <StatusBar style={tema.claro ? "dark" : "light"} />
        <MejorasWeb />

        {paginaPublica ?? (!mostrarApp ? (
          <Inicio
            onGoLogin={irAlLoginReal}
            onGoRegistro={() => cambiarVista(true, "Registro")}
            onAbrirPagina={abrirPagina}
          />
        ) : (
          <RootFlowProvider value={{ volverAlInicio, puedeVolver: true }}>
            <Suspense fallback={cargando}>
              <AppNavigator rutaInicial={rutaInicial} />
            </Suspense>
          </RootFlowProvider>
        ))}

        <Animated.View
          aria-hidden
          pointerEvents="none"
          style={tema.estilo([
            styles.pageTransition,
            {
              transform: [{ translateY: progreso.interpolate({ inputRange: [-1, 1], outputRange: [-height, height] }) }],
            },
          ])}
        >
          <Text style={tema.estilo(styles.transitionLogo)}>
            logitrak<Text style={tema.estilo(styles.logoDot)}>.</Text>
          </Text>
        </Animated.View>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: "hidden",
  },

  pageTransition: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#0e0e0e",
    zIndex: 9999,
    justifyContent: "center",
    alignItems: "center",
  },

  transitionLogo: {
    color: "#FFD700",
    fontSize: 32,
    fontWeight: "800",
    fontFamily: "DMSans_700Bold",
  },

  logoDot: {
    color: "#FFD700",
  },

  loadingContainer: {
    flex: 1,
    backgroundColor: "#0e0e0e",
    justifyContent: "center",
    alignItems: "center",
  },

  loadingText: {
    color: "#FFD700",
    fontSize: 18,
    fontWeight: "700",
  },
});
