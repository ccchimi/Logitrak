import { DISENO } from "../theme/diseno";
import { Platform, StyleSheet } from "react-native";
import { TEMA } from "../theme/colores";

const COLORS = {
  black: DISENO.fondo,
  blackSoft: DISENO.superficie,
  blackCard: DISENO.tarjeta,
  white: TEMA.colores.blanco,
  offwhite: "#F8F8F8",
  accent: DISENO.amarillo,
  accentSoft: "rgba(255, 215, 0, 0.14)",
  muted: "rgba(255, 255, 255, 0.58)",
  mutedStrong: "rgba(255, 255, 255, 0.78)",
  border: "rgba(255, 255, 255, 0.1)",
  borderStrong: "rgba(255, 255, 255, 0.18)",
  success: "#10B981",
  violet: "#A855F7",
  cyan: "#22D3EE",
  pink: "#FB00D4",
};

const shadow = Platform.select({
  ios: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
  },
  android: {
    elevation: 6,
  },
  default: {},
});

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.black,
  },

  keyboardAvoiding: {
    flex: 1,
  },

  container: {
    flex: 1,
    backgroundColor: COLORS.black,
  },

  contentAngosto: {
    paddingHorizontal: 16,
  },

  content: {
    flex: 1,
    paddingHorizontal: 42,
    paddingTop: 0,
  },

  headerCard: {
    backgroundColor: COLORS.blackSoft,
    borderRadius: 28,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...shadow,
  },

  headerInfo: {
    flexDirection: "row",
    alignItems: "center",
  },

  headerCompact: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.blackSoft,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },

  headerCompactTextos: {
    flex: 1,
  },

  headerCompactKicker: {
    color: COLORS.accent,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.1,
    textTransform: "uppercase",
  },

  headerCompactTitle: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "900",
    letterSpacing: -0.3,
  },

  headerTextBox: {
    flex: 1,
    marginLeft: 14,
  },

  headerKicker: {
    color: COLORS.accent,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: 2,
  },

  headerTitle: {
    color: COLORS.white,
    fontSize: 31,
    fontWeight: "900",
    letterSpacing: -0.7,
  },

  headerSubtitle: {
    color: COLORS.mutedStrong,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
    fontWeight: "600",
  },

  boxyLogoWrapper: {
    width: 64,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
  },

  boxyPulseGlow: {
    position: "absolute",
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "rgba(255, 214, 0, 0.06)",
    borderWidth: 1,
    borderColor: "rgba(255, 214, 0, 0.22)",
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 12,
  },

  boxyAuraCore: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "rgba(255, 215, 0, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.45)",
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 16,
    elevation: 10,
  },

  userAvatar: {
    minWidth: 42,
    minHeight: 42,
    borderRadius: 21,
    backgroundColor: COLORS.blackCard,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  userAvatarText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "900",
  },

  messagesScroll: {
    flex: 1,
  },

  messagesContent: {
    paddingTop: 8,
    paddingBottom: 18,
  },

  messageRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 34,
  },

  botRow: {
    justifyContent: "flex-start",
  },

  userRow: {
    justifyContent: "flex-end",
  },

  messageContent: {
    maxWidth: "76%",
    paddingTop: 2,
  },

  messageContentCotizacion: {
    flex: 1,
    maxWidth: 560,
  },

  botMessageContent: {
    alignItems: "flex-start",
    marginLeft: 10,
  },

  userMessageContent: {
    alignItems: "flex-end",
  },

  messageAuthor: {
    color: COLORS.accent,
    fontSize: 12,
    fontFamily: DISENO.cuerpo,
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },

  botMessageText: {
    color: COLORS.white,
    fontSize: 15,
    fontFamily: DISENO.cuerpo,
    lineHeight: 23,
    backgroundColor: "#343C3B",
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },

  // Respuesta que se puede corregir tocándola (US-02): área de al menos 44 × 44.
  respuestaEditable: {
    minHeight: 44,
    minWidth: 44,
    alignItems: "flex-end",
    justifyContent: "center",
  },

  respuestaEditableAviso: {
    color: COLORS.mutedStrong,
    fontSize: 12,
    fontFamily: DISENO.cuerpo,
    marginTop: 4,
    textDecorationLine: "underline",
  },

  cotizacionReemplazada: {
    color: COLORS.mutedStrong,
    fontSize: 13,
    fontFamily: DISENO.cuerpo,
    fontStyle: "italic",
    marginTop: 12,
  },

  userMessageText: {
    fontSize: 15,
    fontFamily: DISENO.cuerpo,
    lineHeight: 23,
    textAlign: "right",
    backgroundColor: "#C8BCD2",
    color: "#232927",
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },

  thinkingText: {
    color: COLORS.accent,
    fontSize: 16,
    fontWeight: "900",
    lineHeight: 23,
  },

  resultadoCardChat: {
    width: "100%",
    marginTop: 14,
    backgroundColor: COLORS.blackSoft,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },

  resultadoTitulo: {
    color: COLORS.accent,
    fontSize: 16,
    fontWeight: "900",
    marginBottom: 14,
  },

  resultadoHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },

  badgeConfianza: {
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: "hidden",
  },

  // Colores de texto aclarados para llegar a 4,5:1 sobre la tarjeta (US-04).
  badgeConfianzaAlta: {
    color: "#34D399",
    backgroundColor: "rgba(16, 185, 129, 0.14)",
  },

  badgeConfianzaMedia: {
    color: COLORS.accent,
    backgroundColor: COLORS.accentSoft,
  },

  badgeConfianzaBaja: {
    color: "#FCA5A5",
    backgroundColor: "rgba(248, 113, 113, 0.14)",
  },

  resultadoMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 12,
  },

  metaItem: {
    backgroundColor: COLORS.blackCard,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexGrow: 1,
  },

  metaLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 2,
  },

  metaValor: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "900",
  },

  resultadoSeccionTitulo: {
    color: COLORS.accent,
    fontSize: 12,
    fontFamily: DISENO.cuerpo,
    textTransform: "uppercase",
    letterSpacing: 0.7,
    marginTop: 10,
    marginBottom: 6,
  },

  desgloseBox: {
    backgroundColor: COLORS.blackCard,
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  desgloseLinea: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: 4,
    gap: 10,
  },

  desgloseConcepto: {
    color: COLORS.mutedStrong,
    fontSize: 12,
    fontWeight: "700",
    flex: 1,
    lineHeight: 17,
  },

  desgloseMonto: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "900",
  },

  desgloseDescuento: {
    color: COLORS.success,
    fontSize: 12,
    fontWeight: "900",
  },

  protocoloTexto: {
    color: COLORS.cyan,
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 18,
  },

  advertenciaTexto: {
    color: COLORS.accent,
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 18,
  },

  validezTexto: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 4,
    marginBottom: 12,
  },

  resultadoLinea: {
    marginBottom: 11,
  },

  resultadoLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 3,
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },

  resultadoValor: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "900",
  },

  resultadoPrecio: {
    color: COLORS.accent,
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: -0.5,
  },

  resultadoExplicacion: {
    color: COLORS.offwhite,
    fontSize: 14,
    lineHeight: 20,
    fontStyle: "italic",
    marginTop: 4,
  },

  resultadoSla: {
    color: COLORS.success,
    fontSize: 13,
    fontWeight: "900",
    lineHeight: 19,
    marginTop: 10,
    marginBottom: 13,
  },

  botonConfirmar: {
    backgroundColor: COLORS.success,
    minHeight: 48,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 14,
  },

  // Texto oscuro sobre el verde: el blanco daba 2,5:1 (US-04).
  botonConfirmarTexto: {
    color: COLORS.black,
    fontSize: 14,
    fontWeight: "900",
    textAlign: "center",
  },

  composerShell: {
    backgroundColor: "#3B3B3B",
    borderRadius: 22,
    marginHorizontal: 42,
    marginBottom: 30,
    borderTopWidth: 0,
    borderTopColor: COLORS.border,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: Platform.OS === "ios" ? 22 : 14,
  },

  composerAngosto: {
    marginHorizontal: 12,
    marginBottom: 12,
  },

  inputMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },

  inputLabel: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "900",
  },

  optionalBadge: {
    color: COLORS.accent,
    fontSize: 12,
    fontWeight: "900",
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: "hidden",
  },

  inputRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  textInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    // Más oscuro que el cuadro, con borde: que se vea dónde se escribe.
    backgroundColor: "#2A2A2A",
    borderRadius: 18,
    paddingHorizontal: 16,
    color: COLORS.white,
    fontSize: 15,
    fontFamily: DISENO.cuerpo,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    marginRight: 10,
  },

  sendButton: {
    flexShrink: 0,
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },

  sendButtonActive: {
    backgroundColor: COLORS.accent,
  },

  sendButtonDisabled: {
    backgroundColor: "#3A3A3A",
  },

  sendButtonText: {
    color: COLORS.black,
    fontSize: 24,
    fontWeight: "900",
    marginTop: -2,
  },

  // Sugerencias de dirección (US-01): botones de al menos 44 × 44.
  sugerencias: {
    gap: 8,
    marginBottom: 12,
  },

  sugerenciaBoton: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: "center",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accentSoft,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },

  sugerenciaTexto: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "700",
  },

  skipButton: {
    alignSelf: "flex-start",
    marginTop: 10,
    paddingVertical: 6,
    paddingHorizontal: 2,
  },

  cancelarCorreccion: {
    minHeight: 44,
    justifyContent: "center",
  },

  skipButtonText: {
    color: COLORS.mutedStrong,
    fontSize: 13,
    fontWeight: "800",
    textDecorationLine: "underline",
  },

  finalActions: {
    backgroundColor: "#3B3B3B",
    borderRadius: 22,
    marginHorizontal: 42,
    marginBottom: 30,
    borderTopWidth: 0,
    borderTopColor: COLORS.border,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: Platform.OS === "ios" ? 22 : 14,
  },

  restartButton: {
    minHeight: 50,
    borderRadius: 16,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },

  restartButtonText: {
    color: COLORS.black,
    fontSize: 15,
    fontWeight: "900",
  },

  fila: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  columnaMedio: {
    width: "48%",
  },

  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.blackCard,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },

  backButtonText: {
    color: COLORS.white,
    fontSize: 28,
    fontWeight: "900",
    lineHeight: 30,
    marginTop: -2,
  },
});
