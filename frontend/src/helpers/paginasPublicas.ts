// Páginas que se ven sin iniciar sesión, desde la portada o con un link
// directo (?pagina=privacidad), por ejemplo para la ficha de Play Store.
export type PaginaPublica = "terminos" | "privacidad" | "eliminar-cuenta" | "arrepentimiento";

const PAGINAS: readonly PaginaPublica[] = ["terminos", "privacidad", "eliminar-cuenta", "arrepentimiento"];
export const PARAMETRO_PAGINA = "pagina";

export function paginaDeUrl(busqueda: string): PaginaPublica | null {
  const valor = new URLSearchParams(busqueda).get(PARAMETRO_PAGINA)?.trim().toLowerCase();
  return PAGINAS.find((p) => p === valor) ?? null;
}

// Contacto para el botón de arrepentimiento: un email o un teléfono.
export function contactoValido(texto: string): boolean {
  const t = texto.trim();
  if (t.includes("@")) {
    const [usuario, dominio, ...resto] = t.split("@");
    const partes = (dominio ?? "").split(".");
    return (
      resto.length === 0 &&
      usuario.length > 0 &&
      !/\s/.test(t) &&
      partes.length >= 2 &&
      partes.every((p) => p.length > 0) &&
      partes[partes.length - 1].length >= 2
    );
  }
  return /^[+\d][\d\s()-]*$/.test(t) && t.replace(/\D/g, "").length >= 8;
}

// Acepta "trk-2026-000123" o con espacios y lo deja como lo guarda el sistema.
export function normalizarCodigoEnvio(texto: string): string {
  return texto.trim().toUpperCase().replace(/\s+/g, "");
}

export function codigoEnvioValido(texto: string): boolean {
  return /^TRK-\d{4}-\d{6}$/.test(normalizarCodigoEnvio(texto));
}
