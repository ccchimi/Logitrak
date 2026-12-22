import { Platform } from "react-native";

/**
 * Cómo se cierra el teclado al arrastrar una lista. En la web va "none": allá
 * cualquier desplazamiento, incluso el automático (un mensaje nuevo que baja el
 * chat, un campo que se acomoda a la vista), cuenta como arrastre y le sacaba el
 * foco al campo, así que en el celular el teclado se cerraba solo.
 */
export const CIERRE_TECLADO = Platform.select({
  ios: "interactive",
  android: "on-drag",
  default: "none",
} as const);
