import { StyleSheet } from "react-native";
import { DISENO as D, RADIOS } from "../theme/diseno";

export const estilosMetodos = StyleSheet.create({
  contenido: { padding: 28, paddingTop: 12, alignItems: "center" },
  bloque: { width: "100%", maxWidth: 1180, gap: 22 },
  flex: { flex: 1, minWidth: 0, gap: 4 },
  fila: { flexDirection: "row", alignItems: "center", gap: 12 },
  opciones: { gap: 12 },
  horizontal: { flexDirection: "row" },
  panel: {
    backgroundColor: D.superficie, borderColor: D.borde, borderWidth: 1,
    borderRadius: RADIOS.tarjeta, padding: 18, gap: 14, minWidth: 0,
    boxShadow: "0 4px 14px rgba(0,0,0,0.07)",
  },
  opcion: { flexDirection: "row", flexGrow: 1, flexShrink: 1, gap: 12 },
  icono: {
    width: 40, height: 40, borderRadius: RADIOS.contenedor, alignItems: "center",
    justifyContent: "center", backgroundColor: "rgba(255,222,0,0.12)",
  },
  titulo: { fontFamily: D.negrita, color: D.texto, fontSize: 32 },
  seccion: { fontFamily: D.titulo, color: D.texto, fontSize: 19 },
  nombre: { fontFamily: D.titulo, color: D.texto, fontSize: 16 },
  texto: { fontFamily: "DMSans_400Regular", color: D.secundario, fontSize: 15, lineHeight: 22 },
  registro: { borderTopWidth: 1, borderTopColor: D.borde, paddingTop: 14, gap: 12 },
  acciones: { flexDirection: "row", flexWrap: "wrap", gap: 10, alignItems: "center" },
  estado: { fontFamily: D.medio, fontSize: 14, color: D.amarillo },
  vacio: { alignItems: "center", gap: 12, paddingVertical: 8 },
});
