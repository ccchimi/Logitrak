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
 * encima y corre la vista, así que lo que está abajo (el campo del chat, el
 * botón de enviar) queda tapado. Se ajusta la altura de la raíz a la parte
 * visible de la pantalla y se vuelve la página a su lugar.
 */
export function ajustarAlturaWebAlTeclado() {
  if (Platform.OS !== "web" || typeof window === "undefined") return;
  const vista = window.visualViewport;
  const raiz = document.getElementById("root");
  if (!vista || !raiz) return;
  const ajustar = () => {
    const tapado = window.innerHeight - vista.height;
    // Diferencias chicas son la barra de direcciones que aparece y desaparece.
    if (tapado > 120) {
      raiz.style.height = `${vista.height}px`;
      if (window.scrollY !== 0 || vista.offsetTop !== 0) window.scrollTo(0, 0);
    } else {
      raiz.style.height = "";
    }
  };
  vista.addEventListener("resize", ajustar);
  vista.addEventListener("scroll", ajustar);
  // Al tocar un campo, el teclado termina de abrir un instante después.
  document.addEventListener("focusin", () => setTimeout(ajustar, 350));
  document.addEventListener("focusout", () => setTimeout(ajustar, 350));
}
