import { useTema } from "./src/hooks/useTema";
import React, { useEffect, useRef, useState } from "react";

import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";

import { useFonts } from "expo-font";

import {
  Syne_400Regular,
  Syne_700Bold,
  Syne_800ExtraBold,
} from "@expo-google-fonts/syne";

import {
  DMSans_300Light,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";

import MejorasWeb from "./src/components/MejorasWeb";
import { useMovimientoReducido } from "./src/hooks/useMovimientoReducido";
import AppNavigator from "./src/navigation/AppNavigator";
import Inicio from "./src/screens/Inicio";
import EscaneoEnTelefonoScreen from "./src/screens/EscaneoEnTelefonoScreen";
import { codigoDeEscaneo } from "./src/helpers/traspasoIdentidad";
import { RootFlowProvider } from "./src/navigation/RootFlowContext";
import { restaurarSesion } from "./src/services/authService";
import { registrarTelefono } from "./src/services/pushService";

// Si la Web App se abrió desde el QR de la postulación (pendiente #3), el
// teléfono solo hace el escaneo del DNI: no hace falta iniciar sesión.
const CODIGO_ESCANEO =
  typeof window !== "undefined" && window.location ? codigoDeEscaneo(window.location.search) : null;

export default function App() {
  const tema = useTema();
  const { height } = useWindowDimensions();
  const reducido = useMovimientoReducido();

  const [fontsLoaded, fontError] = useFonts({
    Syne_400Regular,
    Syne_700Bold,
    Syne_800ExtraBold,
    DMSans_300Light,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    Poppins_400Regular: require("./assets/fonts/Poppins-Regular.ttf"),
    Poppins_500Medium: require("./assets/fonts/Poppins-Medium.ttf"),
    Poppins_600SemiBold: require("./assets/fonts/Poppins-SemiBold.ttf"),
    Poppins_700Bold: require("./assets/fonts/Poppins-Bold.ttf"),
    MaterialIcons: require("./assets/fonts/MaterialIcons.ttf"),
  });

  const [mostrarApp, setMostrarApp] = useState(false);
  const [rutaInicial, setRutaInicial] = useState<string | null>(null);
  const [sesionVerificada, setSesionVerificada] = useState(false);

  useEffect(() => {
    let activo = true;

    restaurarSesion()
      .then((usuario) => {
        if (!activo) return;
        if (usuario) {
          void registrarTelefono();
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

  const transitionY = useRef(new Animated.Value(height)).current;

  const irAlLoginReal = () => {
    transitionY.setValue(height);

    Animated.timing(transitionY, {
      toValue: 0,
      duration: reducido ? 0 : 260,
      easing: Easing.bezier(0.77, 0, 0.175, 1),
      useNativeDriver: true,
    }).start(() => {
      setRutaInicial(null);
      setMostrarApp(true);

      requestAnimationFrame(() => {
        Animated.timing(transitionY, {
          toValue: -height,
          duration: reducido ? 0 : 260,
          easing: Easing.bezier(0.77, 0, 0.175, 1),
          useNativeDriver: true,
        }).start(() => {
          transitionY.setValue(height);
        });
      });
    });
  };

  const volverAlInicio = () => {
    transitionY.setValue(height);

    Animated.timing(transitionY, {
      toValue: 0,
      duration: reducido ? 0 : 260,
      easing: Easing.bezier(0.77, 0, 0.175, 1),
      useNativeDriver: true,
    }).start(() => {
      setMostrarApp(false);

      requestAnimationFrame(() => {
        Animated.timing(transitionY, {
          toValue: -height,
          duration: reducido ? 0 : 260,
          easing: Easing.bezier(0.77, 0, 0.175, 1),
          useNativeDriver: true,
        }).start(() => {
          transitionY.setValue(height);
        });
      });
    });
  };

  if (CODIGO_ESCANEO && (fontsLoaded || fontError)) {
    return (
      <SafeAreaProvider>
        <StatusBar style={tema.claro ? "dark" : "light"} />
        <EscaneoEnTelefonoScreen codigo={CODIGO_ESCANEO} />
      </SafeAreaProvider>
    );
  }

  if ((!fontsLoaded && !fontError) || !sesionVerificada) {
    return (
      <View style={tema.estilo(styles.loadingContainer)}>
        <Text style={tema.estilo(styles.loadingText)}>Cargando...</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <View testID="logitrak-root" style={tema.estilo(styles.root)}>
        <StatusBar style={tema.claro ? "dark" : "light"} />
        <MejorasWeb />

        {!mostrarApp ? (
          <Inicio onGoLogin={irAlLoginReal} />
        ) : (
          <RootFlowProvider value={{ volverAlInicio, puedeVolver: true }}>
            <AppNavigator rutaInicial={rutaInicial} />
          </RootFlowProvider>
        )}

        <Animated.View
          pointerEvents="none"
          style={tema.estilo([
            styles.pageTransition,
            {
              transform: [{ translateY: transitionY }],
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
