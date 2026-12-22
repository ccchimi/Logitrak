import React, { useEffect, useRef, useState } from "react";
import type { RefView } from "../types/refs";
import { Dimensions, Keyboard, Platform, View, type KeyboardEvent, type ViewProps } from "react-native";

/*
 * Reemplazo de KeyboardAvoidingView. Aquel calcula cuánto tapa el teclado con la
 * posición de la vista relativa a su padre, así que dentro de un SafeAreaView o
 * debajo de un encabezado se queda corto y el campo para escribir queda medio
 * tapado. Acá se mide la vista en la ventana y se agrega abajo exactamente lo
 * que el teclado le pisa, en iOS y en Android.
 *
 * En la web no hace nada: allí la altura de la página ya sigue al teclado
 * (ver ajustarAlturaWebAlTeclado).
 */
export default function EvitarTeclado({ style, children, ...props }: ViewProps) {
  const ref = useRef<RefView>(null);
  const [relleno, guardarRelleno] = useState(0);

  useEffect(() => {
    if (Platform.OS === "web") return;
    const medir = (topeTeclado: number) => {
      ref.current?.measureInWindow((_x: number, y: number, _ancho: number, alto: number) => {
        // El relleno actual también cuenta en el alto medido.
        guardarRelleno(previo => Math.max(0, Math.round(y + alto - previo - topeTeclado)));
      });
    };
    const alMostrar = (e: KeyboardEvent) => medir(e.endCoordinates.screenY);
    const alOcultar = () => guardarRelleno(0);
    const subs = Platform.OS === "ios"
      ? [Keyboard.addListener("keyboardWillChangeFrame", alMostrar), Keyboard.addListener("keyboardWillHide", alOcultar)]
      : [Keyboard.addListener("keyboardDidShow", alMostrar), Keyboard.addListener("keyboardDidHide", alOcultar)];
    const dim = Dimensions.addEventListener("change", alOcultar);
    return () => { subs.forEach(s => s.remove()); dim.remove(); };
  }, []);

  return (
    <View ref={ref} style={[style, relleno > 0 && { paddingBottom: relleno }]} {...props}>
      {children}
    </View>
  );
}

/*
 * Safari en el iPhone no achica la página cuando aparece el teclado: lo dibuja
 * encima y corre la parte visible para centrar el campo. Si la app se queda en
 * su lugar, lo de abajo queda tapado y, al correrse la vista, aparece una franja
 * negra. Mientras el teclado está abierto, la raíz se fija exactamente sobre la
 * parte visible (alto y posición) y la sigue cada vez que Safari la mueve.
 */
export function ajustarAlturaWebAlTeclado() {
  if (Platform.OS !== "web" || typeof window === "undefined") return;
  const vista = window.visualViewport;
  const raiz = document.getElementById("root");
  if (!vista || !raiz) return;
  const soltar = () => {
    raiz.style.position = "";
    raiz.style.top = "";
    raiz.style.left = "";
    raiz.style.width = "";
    raiz.style.height = "";
  };
  const ajustar = () => {
    const tapado = document.documentElement.clientHeight - vista.height;
    // Diferencias chicas son la barra de direcciones que aparece y desaparece.
    if (tapado > 120) {
      raiz.style.position = "fixed";
      raiz.style.top = `${vista.offsetTop}px`;
      raiz.style.left = `${vista.offsetLeft}px`;
      raiz.style.width = `${vista.width}px`;
      raiz.style.height = `${vista.height}px`;
    } else {
      soltar();
    }
  };
  vista.addEventListener("resize", ajustar);
  vista.addEventListener("scroll", ajustar);
  // Al tocar un campo, el teclado termina de abrir un instante después.
  document.addEventListener("focusin", () => setTimeout(ajustar, 350));
  document.addEventListener("focusout", () => setTimeout(ajustar, 350));
}
