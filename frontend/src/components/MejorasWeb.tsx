import { DISENO, RADIOS } from "../theme/diseno";
import { useEffect } from "react";
import { useTema } from "../hooks/useTema";
import { Platform } from "react-native";

export default function MejorasWeb() {
  const tema = useTema();
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const style = document.createElement("style");
    style.textContent = `
      :root { color-scheme: ${tema.claro ? "light" : "dark"}; background: ${tema.colores.fondo}; }
      html, body, #root { height: 100%; overflow: clip; }
      @supports (height: 100dvh) { html, body, #root { height: 100dvh; } }
      /* En el iPhone un campo con letra de menos de 16 px agranda la página al
         tocarlo y la deja desencajada. */
      @media (max-width: 899px), (pointer: coarse) { input, textarea, select { font-size: max(16px, 1em) !important; } }
      [data-testid="logitrak-root"] { overflow: clip !important; }
      * { box-sizing: border-box; }
      :is([role="button"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], [role="link"], [role="combobox"], button, a, input, textarea, select) {
        transition: background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease, opacity 140ms ease, filter 140ms ease;
        touch-action: manipulation;
      }
      :is([tabindex], [role="link"], a, button, select):focus-visible {
        outline: 3px solid ${tema.colores.acento} !important; outline-offset: 2px;
        box-shadow: 0 0 0 2px ${tema.colores.fondo} !important;
      }
      input:focus, textarea:focus { outline: 2px solid ${tema.colores.acento}; outline-offset: 2px; }
      [data-testid="campo-logitrak"] :is(input, textarea) {
        outline: none !important; border: 0 !important; box-shadow: none !important;
      }
      [data-testid="campo-logitrak"] input:-webkit-autofill {
        -webkit-text-fill-color: ${tema.colores.texto};
        caret-color: ${tema.colores.texto};
        box-shadow: inset 0 0 0 1000px ${tema.claro ? tema.colores.campo : DISENO.campoOscuro} !important;
      }
      @media (forced-colors: active) {
        :focus-visible { outline: 3px solid Highlight !important; }
        [data-testid="campo-logitrak"]:focus-within { border-color: Highlight !important; }
      }
      input, textarea, select { border-radius: ${RADIOS.input}px; }
      input, textarea { scroll-margin-block: min(100px, 18vh); }
      :is([role="button"], [role="radio"], [role="tab"], [role="link"], [role="alert"], [role="dialog"]) {
        overflow-wrap: anywhere;
      }
      :is([role="button"], [role="link"], [role="radio"], [role="switch"], [role="tab"]):focus-visible {
        scroll-margin-block: 16px;
      }
      @media (hover: hover) {
        :is([role="button"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], button):not(:disabled, [aria-disabled="true"]):hover {
          filter: brightness(${tema.claro ? 0.94 : 1.09});
        }
      }
      :is([role="button"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], [role="link"], [role="combobox"]):not(:disabled, [aria-disabled="true"]):active {
        filter: brightness(0.89);
      }
      [aria-disabled="true"] { cursor: not-allowed; }
      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
      }
    `;
    document.head.appendChild(style);
    return () => style.remove();
  }, [tema]);
  return null;
}
