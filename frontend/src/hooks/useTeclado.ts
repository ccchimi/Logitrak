import { useEffect, useRef, useState } from "react";
import { Keyboard, Platform, TextInput, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import type { RefScrollView, RefView } from "../types/refs";

/** true mientras el teclado del celular está abierto (en la web, mirando la parte visible). */
export function useTecladoVisible() {
  const [visible, cambiar] = useState(false);
  useEffect(() => {
    if (Platform.OS === "web") {
      const vista = typeof window !== "undefined" ? window.visualViewport : null;
      if (!vista) return;
      const medir = () => cambiar(document.documentElement.clientHeight - vista.height > 120);
      vista.addEventListener("resize", medir);
      return () => vista.removeEventListener("resize", medir);
    }
    const subs = Platform.OS === "ios"
      ? [Keyboard.addListener("keyboardWillShow", () => cambiar(true)), Keyboard.addListener("keyboardWillHide", () => cambiar(false))]
      : [Keyboard.addListener("keyboardDidShow", () => cambiar(true)), Keyboard.addListener("keyboardDidHide", () => cambiar(false))];
    return () => subs.forEach(s => s.remove());
  }, []);
  return visible;
}

const MARGEN = 24;

/*
 * Mantiene a la vista el campo donde se está escribiendo: al abrirse el teclado
 * y cada vez que se pasa a otro campo (por ejemplo con "siguiente"), si el campo
 * queda debajo del teclado, desplaza el formulario lo justo para mostrarlo.
 * Se usa con un ScrollView: <ScrollView ref={ref} onScroll={onScroll} scrollEventThrottle={16}>.
 */
export function useCampoVisible() {
  const ref = useRef<RefScrollView>(null);
  const desplazado = useRef(0);
  const topeTeclado = useRef<number | null>(null);

  useEffect(() => {
    if (Platform.OS === "web") return;
    const mostrar = () => {
      const scroll = ref.current;
      const campo = TextInput.State.currentlyFocusedInput() as unknown as RefView | null;
      const tope = topeTeclado.current;
      if (!scroll || !campo || tope == null) return;
      campo.measureInWindow((_x: number, y: number, _ancho: number, alto: number) => {
        const sobrante = y + alto + MARGEN - tope;
        if (sobrante > 0) scroll.scrollTo({ y: desplazado.current + sobrante, animated: true });
      });
    };
    // El campo nuevo recibe el foco un instante después del evento del teclado.
    const programar = () => setTimeout(mostrar, 120);
    const subs = [
      Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillChangeFrame" : "keyboardDidShow", e => {
        topeTeclado.current = e.endCoordinates.screenY;
        programar();
      }),
      Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => {
        topeTeclado.current = null;
      }),
    ];
    // Pasar de un campo a otro no vuelve a abrir el teclado: se revisa al cambiar el foco.
    let anterior: unknown = null;
    const vigilar = setInterval(() => {
      const actual = TextInput.State.currentlyFocusedInput();
      if (actual !== anterior) {
        anterior = actual;
        if (actual && topeTeclado.current != null) programar();
      }
    }, 250);
    return () => { subs.forEach(s => s.remove()); clearInterval(vigilar); };
  }, []);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    desplazado.current = e.nativeEvent.contentOffset.y;
  };
  return { ref, onScroll };
}
