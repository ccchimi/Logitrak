type EventoTecla = { nativeEvent: unknown; preventDefault?: () => void };

/**
 * En la web, un campo de varias líneas agrega un salto con Enter y no envía.
 * Esto hace que Enter envíe y Shift+Enter baje de línea, como en cualquier
 * chat. En el teléfono no hace nada: ahí se envía con el botón.
 */
export function enterEnvia(e: EventoTecla, enviar: () => void, plataforma: string) {
  const tecla = e.nativeEvent as { key?: string; shiftKey?: boolean };
  if (plataforma !== "web" || tecla.key !== "Enter" || tecla.shiftKey) return;
  e.preventDefault?.();
  enviar();
}
