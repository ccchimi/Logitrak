import { StyleSheet } from "react-native";
import { DISENO as D, RADIOS } from "../../theme/diseno";

export const s = StyleSheet.create({
  pagina: { padding: 16, paddingBottom: 48 },
  contenido: { width: "100%", maxWidth: 1152, alignSelf: "center", gap: 18 },
  fila: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10 },
  extremos: { justifyContent: "space-between" },
  columnas: { flexDirection: "row", flexWrap: "wrap", gap: 18, alignItems: "flex-start" },
  columna: { flexGrow: 1, flexShrink: 1, flexBasis: 350, minWidth: 0 },
  panel: {
    backgroundColor: D.superficie, borderRadius: RADIOS.tarjeta, borderWidth: 1, borderColor: D.borde,
    padding: 18, gap: 16, boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
  },
  grupo: { gap: 12 },
  dato: { gap: 3, minWidth: 0 },
  celda: { flexBasis: 130, flexGrow: 1, flexShrink: 1, minWidth: 0 },
  titulo: { fontFamily: D.negrita, fontSize: 26, color: D.texto },
  seccion: { fontFamily: D.titulo, fontSize: 18, color: D.texto, flexShrink: 1 },
  texto: { fontFamily: "DMSans_400Regular", fontSize: 15, lineHeight: 22, color: D.secundario },
  valor: { fontFamily: "DMSans_700Bold", fontSize: 17, color: D.texto },
  saldo: { fontFamily: D.negrita, fontSize: 32, color: D.fondo },
  destacado: { backgroundColor: D.amarillo, padding: 16, borderRadius: RADIOS.tarjeta, gap: 4 },
  tarjeta: { backgroundColor: D.profundo, padding: 16, borderRadius: RADIOS.tarjeta, gap: 14 },
  division: { borderTopWidth: 1, borderColor: D.borde, paddingTop: 16, gap: 10 },
  filtro: { borderRadius: RADIOS.navegacion, borderWidth: 1, minHeight: 44, paddingHorizontal: 14, justifyContent: "center" },
  etiqueta: { color: D.fondo, fontFamily: "DMSans_700Bold", fontSize: 14 },
  estado: { borderRadius: RADIOS.etiqueta, paddingHorizontal: 10, paddingVertical: 5 },
  referencia: { userSelect: "text" },
});
