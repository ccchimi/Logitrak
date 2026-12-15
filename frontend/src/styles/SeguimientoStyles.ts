import { DISENO, FORMA, RADIOS } from '../theme/diseno';
import { Platform, StyleSheet } from 'react-native';

export const COLORS = {
    bg: DISENO.fondo,
    surface: DISENO.superficie,
    card: DISENO.tarjeta,
    cardDeep: DISENO.profundo,
    white: '#FFFFFF',
    accent: DISENO.amarillo,
    accentSoft: 'rgba(255, 215, 0, 0.12)',
    ink: DISENO.fondo,
    muted: 'rgba(255, 255, 255, 0.55)',
    mutedStrong: 'rgba(255, 255, 255, 0.78)',
    border: 'rgba(255, 255, 255, 0.08)',
    borderStrong: 'rgba(255, 255, 255, 0.16)',
    borderAccent: 'rgba(255, 215, 0, 0.30)',
    green: '#10B981',
    amber: '#F59E0B',
    red: '#EF4444',
};

export const FONTS = {
    title: 'Poppins_600SemiBold',
    titleBold: 'Poppins_600SemiBold',
    text: 'Poppins_400Regular',
    textMedium: 'Poppins_500Medium',
};

const panelShadow = Platform.select({
    ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.16,
        shadowRadius: 12,
    },
    android: { elevation: 16 },
    default: {},
});

const chipShadow = Platform.select({
    ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.16,
        shadowRadius: 14,
    },
    android: { elevation: 4 },
    default: {},
});

export const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.bg,
    },

    mapa: {
        ...StyleSheet.absoluteFill,
    },

    headerFlotante: {
        position: 'absolute',
        left: 16,
        right: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 20,
    },

    backButton: {
        width: 44,
        height: 44,
        borderRadius: RADIOS.boton,
        backgroundColor: 'rgba(14, 14, 14, 0.92)',
        borderWidth: 1,
        borderColor: COLORS.borderStrong,
        alignItems: 'center',
        justifyContent: 'center',
        ...chipShadow,
    },

    backButtonText: {
        color: COLORS.white,
        fontSize: 24,
        fontWeight: '900',
        marginTop: -2,
    },

    liveChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: 'rgba(14, 14, 14, 0.92)',
        borderWidth: 1,
        borderColor: COLORS.borderAccent,
        borderRadius: RADIOS.etiqueta,
        paddingHorizontal: 16,
        paddingVertical: 10,
        ...chipShadow,
    },

    liveDot: {
        width: 9,
        height: 9,
        borderRadius: FORMA.punto,
        backgroundColor: COLORS.red,
    },

    liveChipTexto: {
        color: COLORS.white,
        fontSize: 13,
        fontFamily: FONTS.titleBold,
        letterSpacing: 0.6,
        textTransform: 'uppercase',
    },

    refChip: {
        backgroundColor: 'rgba(14, 14, 14, 0.92)',
        borderWidth: 1,
        borderColor: COLORS.borderStrong,
        borderRadius: RADIOS.etiqueta,
        paddingHorizontal: 14,
        paddingVertical: 10,
        ...chipShadow,
    },

    refChipTexto: {
        color: COLORS.muted,
        fontSize: 12,
        fontFamily: FONTS.textMedium,
    },

    estadoMapa: {
        flex: 1,
        backgroundColor: COLORS.bg,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },

    estadoMapaTexto: {
        marginTop: 12,
        color: COLORS.muted,
        fontSize: 14,
        fontFamily: FONTS.textMedium,
    },

    estadoMapaError: {
        fontSize: 15,
        color: '#FCA5A5',
        textAlign: 'center',
        marginBottom: 16,
        fontFamily: FONTS.textMedium,
        maxWidth: 420,
        lineHeight: 22,
    },

    botonCorregir: {
        backgroundColor: COLORS.accent,
        paddingHorizontal: 22,
        paddingVertical: 12,
        borderRadius: RADIOS.boton,
    },

    botonCorregirTexto: {
        color: COLORS.ink,
        fontFamily: FONTS.titleBold,
        fontSize: 13,
    },

    panel: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(14, 14, 14, 0.97)',
        borderRadius: RADIOS.flotante,
        borderWidth: 1,
        borderBottomWidth: 0,
        borderColor: COLORS.borderStrong,
        paddingHorizontal: 20,
        paddingTop: 14,
        maxHeight: '54%',
        ...panelShadow,
    },

    panelDesktop: {
        left: undefined,
        bottom: undefined,
        right: 20,
        width: 384,
        maxWidth: '38%',
        borderWidth: 1,
        borderBottomWidth: 1,
        maxHeight: '82%',
        paddingHorizontal: 22,
    },

    panelHandle: {
        width: 44,
        height: 5,
        borderRadius: RADIOS.contenedor,
        backgroundColor: COLORS.borderStrong,
    },

    panelToggle: {
        alignSelf: 'center',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 2,
        marginBottom: 10,
    },

    panelToggleHint: {
        color: COLORS.muted,
        fontSize: 11,
        fontFamily: FONTS.textMedium,
        letterSpacing: 0.6,
        textTransform: 'uppercase',
    },

    panelFlecha: {
        color: COLORS.accent,
        fontSize: 12,
        lineHeight: 13,
        textAlign: 'center',
    },

    panelResumen: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 14,
        paddingBottom: 4,
    },

    panelResumenTextos: {
        flex: 1,
    },

    contadorMini: {
        fontSize: 22,
        fontFamily: FONTS.title,
        color: COLORS.accent,
        letterSpacing: 0.6,
        fontVariant: ['tabular-nums'],
    },

    panelContenido: {
        paddingBottom: 10,
    },

    stepperRow: {
        flexDirection: 'row',
        gap: 6,
        marginBottom: 12,
    },

    stepSegmento: {
        flex: 1,
        height: 5,
        borderRadius: RADIOS.progreso,
        backgroundColor: COLORS.card,
    },

    stepSegmentoActivo: {
        backgroundColor: COLORS.accent,
    },

    etapaKicker: {
        color: COLORS.accent,
        fontSize: 10,
        letterSpacing: 2,
        textTransform: 'uppercase',
        fontFamily: FONTS.textMedium,
        marginBottom: 4,
    },

    estadoTitulo: {
        fontSize: 21,
        fontFamily: FONTS.title,
        color: COLORS.white,
        letterSpacing: -0.4,
        marginBottom: 4,
    },

    estadoDetalle: {
        fontSize: 13,
        color: COLORS.muted,
        fontFamily: FONTS.text,
        lineHeight: 19,
        marginBottom: 14,
    },

    choferCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIOS.tarjeta,
        padding: 12,
        marginBottom: 12,
    },

    choferAvatar: {
        width: 44,
        height: 44,
        borderRadius: RADIOS.imagen,
        backgroundColor: COLORS.accentSoft,
        borderWidth: 1,
        borderColor: COLORS.borderAccent,
        alignItems: 'center',
        justifyContent: 'center',
    },

    choferAvatarTexto: {
        fontSize: 18,
    },

    choferTextos: { flex: 1 },

    choferNombre: {
        color: COLORS.white,
        fontSize: 14,
        fontFamily: FONTS.titleBold,
    },

    choferDetalle: {
        color: COLORS.muted,
        fontSize: 12,
        fontFamily: FONTS.text,
        marginTop: 1,
    },

    choferEstado: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(16, 185, 129, 0.35)',
        borderRadius: RADIOS.etiqueta,
        paddingHorizontal: 10,
        paddingVertical: 5,
    },

    choferEstadoDot: {
        width: 7,
        height: 7,
        borderRadius: FORMA.punto,
        backgroundColor: COLORS.green,
    },

    choferEstadoTexto: {
        color: COLORS.green,
        fontSize: 11,
        fontFamily: FONTS.titleBold,
    },

    pedidoCard: {
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.border,
        borderRadius: RADIOS.tarjeta,
        padding: 14,
        marginBottom: 12,
    },

    pedidoHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },

    pedidoTitulo: {
        color: COLORS.muted,
        fontSize: 11,
        fontFamily: FONTS.titleBold,
        textTransform: 'uppercase',
        letterSpacing: 1.2,
    },

    pedidoPrecio: {
        color: COLORS.accent,
        fontSize: 16,
        fontFamily: FONTS.title,
    },

    pedidoProducto: {
        color: COLORS.white,
        fontSize: 15,
        fontFamily: FONTS.titleBold,
        marginBottom: 2,
    },

    pedidoVehiculo: {
        color: COLORS.mutedStrong,
        fontSize: 12,
        fontFamily: FONTS.textMedium,
        marginBottom: 12,
    },

    rutaFila: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
    },

    rutaDotCol: {
        alignItems: 'center',
        width: 12,
        paddingTop: 4,
    },

    rutaDotOrigen: {
        width: 9,
        height: 9,
        borderRadius: RADIOS.contenedor,
        backgroundColor: COLORS.accent,
    },

    rutaDotDestino: {
        width: 9,
        height: 9,
        borderRadius: RADIOS.contenedor,
        backgroundColor: COLORS.green,
    },

    rutaLineaVertical: {
        width: 2,
        flexGrow: 1,
        minHeight: 12,
        backgroundColor: COLORS.borderStrong,
        marginVertical: 3,
    },

    rutaTextos: { flex: 1 },

    rutaLabel: {
        color: COLORS.muted,
        fontSize: 10,
        fontFamily: FONTS.textMedium,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 1,
    },

    rutaValor: {
        color: COLORS.white,
        fontSize: 13,
        fontFamily: FONTS.titleBold,
        lineHeight: 18,
        marginBottom: 8,
    },

    slaCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: COLORS.accentSoft,
        borderWidth: 1,
        borderColor: COLORS.borderAccent,
        borderRadius: RADIOS.tarjeta,
        paddingVertical: 12,
        paddingHorizontal: 16,
        marginBottom: 14,
        gap: 12,
    },

    slaTextos: { flex: 1 },

    slaTitulo: {
        color: COLORS.accent,
        fontSize: 11,
        fontFamily: FONTS.titleBold,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 3,
    },

    slaDetalle: {
        color: COLORS.mutedStrong,
        fontSize: 11,
        fontFamily: FONTS.text,
        lineHeight: 15,
    },

    contador: {
        fontSize: 30,
        fontFamily: FONTS.title,
        color: COLORS.accent,
        letterSpacing: 1,
        fontVariant: ['tabular-nums'],
    },

    contadorVencido: {
        color: COLORS.red,
    },

    slaBarTrack: {
        height: 4,
        borderRadius: RADIOS.progreso,
        backgroundColor: COLORS.card,
        overflow: 'hidden',
        marginBottom: 14,
    },

    slaBarFill: {
        height: 4,
        borderRadius: RADIOS.progreso,
        backgroundColor: COLORS.accent,
    },

    botonVolver: {
        backgroundColor: COLORS.accent,
        minHeight: 50,
        borderRadius: RADIOS.boton,
        justifyContent: 'center',
        alignItems: 'center',
    },

    botonVolverTexto: {
        color: COLORS.ink,
        fontSize: 14,
        fontFamily: FONTS.titleBold,
        letterSpacing: 0.4,
    },
});