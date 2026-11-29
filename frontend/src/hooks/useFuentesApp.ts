import { useEffect, useState } from "react";
import { Platform } from "react-native";
import * as Font from "expo-font";

import {
  DMSans_300Light,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";

const FUENTES = {
  DMSans_300Light,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
  Poppins_400Regular: require("../../assets/fonts/Poppins-Regular.ttf"),
  Poppins_500Medium: require("../../assets/fonts/Poppins-Medium.ttf"),
  Poppins_600SemiBold: require("../../assets/fonts/Poppins-SemiBold.ttf"),
  Poppins_700Bold: require("../../assets/fonts/Poppins-Bold.ttf"),
  MaterialIcons: require("../../assets/fonts/MaterialIcons.ttf"),
};

// La portada avisa al mostrarse y pide su foto en ese momento: se deja un
// margen para que la foto llegue antes de que las fuentes ocupen la conexión.
// (No se espera el onLoad de la foto: si está en caché no se dispara.)
const MARGEN_TRAS_PORTADA_MS = 1500;
// Si la foto no avisa (falla, o no se muestra la portada), se piden igual.
const ESPERA_MAXIMA_MS = 4000;

let portadaAvisada = false;
let margenCumplido = false;
const alCumplirseElMargen = new Set<() => void>();

// La portada avisa cuando se mostró.
export function avisarPortadaLista() {
  if (portadaAvisada) return;
  portadaAvisada = true;
  setTimeout(() => {
    margenCumplido = true;
    alCumplirseElMargen.forEach((f) => f());
    alCumplirseElMargen.clear();
  }, MARGEN_TRAS_PORTADA_MS);
}

// Carga de la Web App en el celular (RNF02): las fuentes son unos 650 KiB y,
// pedidas de entrada, se descargaban antes que la foto de la portada. En la
// web se piden un rato después de mostrar la portada, salvo que hagan falta antes
// (`yaHacenFalta`: la app con sesión, por los íconos). En el teléfono vienen
// dentro de la app y se cargan al arrancar, como siempre. Mientras no
// llegan, en la web se ve una fuente del sistema (public/index.html).
export function useFuentesApp(yaHacenFalta: boolean): boolean {
  const [esperaCumplida, setEsperaCumplida] = useState(Platform.OS !== "web" || margenCumplido);
  const [listas, setListas] = useState(false);
  const pedir = esperaCumplida || yaHacenFalta;

  useEffect(() => {
    if (pedir) return;
    const empezar = () => setEsperaCumplida(true);
    alCumplirseElMargen.add(empezar);
    const t = setTimeout(empezar, ESPERA_MAXIMA_MS);
    return () => {
      alCumplirseElMargen.delete(empezar);
      clearTimeout(t);
    };
  }, [pedir]);

  useEffect(() => {
    if (!pedir) return;
    let activo = true;
    // Si alguna falla se sigue igual, con la fuente del sistema.
    Font.loadAsync(FUENTES)
      .catch(() => undefined)
      .finally(() => {
        if (activo) setListas(true);
      });
    return () => {
      activo = false;
    };
  }, [pedir]);

  return listas;
}
