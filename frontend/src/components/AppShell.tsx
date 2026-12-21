import { espacioParaPlan, planActual, PlanUsuario } from "./PlanUsuario";
import { useTema } from "../hooks/useTema";
import React, { useEffect, useState } from "react";
import {
  Keyboard,
  ScrollView,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { obtenerUsuarioSesion } from "../services/authService";
import { DISENO as D, RADIOS } from "../theme/diseno";
import Icono, { NombreIcono } from "./Icono";
import Campana from "./Campana";
import { NOMBRE_ROL } from "../services/permisos";

const CLIENTE: { ruta: string; icono: NombreIcono; label: string }[] = [
  { ruta: "Home", icono: "dashboard", label: "Dashboard" },
  { ruta: "Cuponera", icono: "ticket", label: "Cuponera" },
  { ruta: "MetodosPago", icono: "wallet", label: "Pago" },
  { ruta: "Perfil", icono: "person", label: "Perfil" },
];
const ADMIN = [
  CLIENTE[0],
  { ruta: "TodosPedidos", icono: "box" as const, label: "Pedidos" },
  { ruta: "UsuariosAdmin", icono: "person" as const, label: "Usuarios" },
  CLIENTE[3],
];
const SOPORTE = [
  CLIENTE[0],
  { ruta: "TodosPedidos", icono: "box" as const, label: "Pedidos" },
  { ruta: "Soporte", icono: "help" as const, label: "Consultas" },
  CLIENTE[3],
];
const CHOFER = [
  { ...CLIENTE[0], ruta: "Chofer" },
  { ruta: "Estadisticas", icono: "chart" as const, label: "Estadísticas" },
  { ruta: "MetodoCobro", icono: "wallet" as const, label: "Cobro" },
  CLIENTE[3],
];
const TITULOS: Record<string, string> = {
  UsuariosAdmin: "Todos los usuarios",
  TodosPedidos: "Todos los pedidos",
  Perfil: "Mi perfil",
  Seguimiento: "Envío en curso",
  SolicitudEnvio: "Boxy IA",
  Soporte: "Soporte",
  Historial: "Envíos",
  TrabajaConNosotros: "Postulación",
  DetalleEnvio: "Detalle de envío",
  ChatEnvio: "Chat del envío",
  Pago: "Método de pago",
  MetodosPago: "Pagos",
  MetodoCobro: "Cobros",
  Notificaciones: "Notificaciones",
};

const MENUS = { cliente: CLIENTE, chofer: CHOFER, admin: ADMIN, soporte: SOPORTE };

type Props = React.PropsWithChildren<{
  route: { name: string };
  navigation: {
    navigate(ruta: string, params: undefined, opciones: { pop: boolean }): void;
    canGoBack(): boolean;
    goBack(): void;
  };
}>;

function UsuarioCabecera({ usuario, compacto, desktop, abrirPerfil }: {
  usuario: ReturnType<typeof obtenerUsuarioSesion>;
  compacto: boolean;
  desktop: boolean;
  abrirPerfil: () => void;
}) {
  const tema = useTema();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const plan = espacioParaPlan(width - insets.left - insets.right, height, fontScale)
    ? planActual(usuario?.rol) : null;
  return (
    <View
      style={tema.estilo([
        s.user,
        plan && { gap: 10 },
        !desktop && { width: "100%", justifyContent: "space-between" },
        compacto && { gap: 8 },
      ])}
    >
      <View pointerEvents="none" style={{ flexShrink: 1, minWidth: 0 }}>
        {!compacto && <Text style={tema.estilo(s.welcome)}>Bienvenido</Text>}
        <Text numberOfLines={compacto ? 1 : 2} style={tema.estilo(s.name)}>{usuario?.nombreCompleto}</Text>
        <Text style={tema.estilo(s.role)}>
          {usuario ? NOMBRE_ROL[usuario.rol] ?? "Usuario" : "Usuario"}
        </Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Abrir mi perfil"
        style={StyleSheet.absoluteFill} onPress={abrirPerfil} />
      {plan && <PlanUsuario plan={plan} />}
      <View pointerEvents="none" style={tema.estilo(s.avatar)}>
        <Icono nombre="person" size={28} color={tema.color("#1D2321")} />
      </View>
    </View>
  );
}

export default function AppShell({ children, navigation, route }: Props) {
  const tema = useTema();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const desktop = width - insets.left - insets.right >= 900;
  const bajo = height < 500;
  const compacto = bajo || fontScale > 1.3;
  const soloIconos = !desktop && (bajo || (width - 32) / 4 < 72 * fontScale);
  const usuario = obtenerUsuarioSesion();
  const items = MENUS[usuario?.rol ?? "cliente"] ?? CLIENTE;
  const [teclado, setTeclado] = useState(false);
  // Alto real de la barra de abajo en el teléfono: el contenido reserva ese
  // espacio al final, así ninguna pantalla queda tapada por la barra.
  const [altoBarra, setAltoBarra] = useState(96);
  useEffect(() => {
    const a = Keyboard.addListener("keyboardDidShow", () => setTeclado(true));
    const b = Keyboard.addListener("keyboardDidHide", () => setTeclado(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  // Pantallas de conversación: tienen su propio campo para escribir abajo, así
  // que en el teléfono no llevan la barra de navegación (lo taparía).
  const chat = ["SolicitudEnvio", "Soporte", "ChatEnvio"].includes(route.name);
  const tracking = route.name === "Seguimiento";
  const conBarra = !desktop && !teclado && !chat && !tracking;
  const cabeceraSimple =
    !desktop && ["Cuponera", "Estadisticas", "TodosPedidos", "UsuariosAdmin"].includes(route.name);
  // En el teléfono la flecha vuelve a la pantalla anterior (del chat al
  // detalle del envío, por ejemplo); si se entró directo, al panel.
  // Ir a una sección de la barra (o al panel, o al perfil) vuelve a la pantalla
  // si ya está abierta en la pila. Sin { pop: true }, React Navigation 7 apila
  // una copia nueva en cada toque: la pila crecía sin fin y las pantallas
  // ocultas seguían consultando al servidor.
  const ir = (ruta: string) => navigation.navigate(ruta, undefined, { pop: true });
  const volver = () => (navigation.canGoBack() ? navigation.goBack() : ir(items[0].ruta));
  const title =
    TITULOS[route.name] ??
    items.find((i) => i.ruta === route.name)?.label ??
    "Dashboard";
  const nav = (
    <View
      accessibilityRole="tablist"
      accessibilityLabel="Navegación principal"
      style={tema.estilo([s.nav, desktop ? s.rail : s.bottom])}
    >
      {items.map((item) => {
        const activo =
          route.name === item.ruta ||
          (item.ruta === "MetodosPago" && route.name === "Pago");
        return (
          <Pressable
            key={item.ruta}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            aria-selected={activo}
            accessibilityState={{ selected: activo }}
            onPress={() => ir(item.ruta)}
            style={({ pressed }) => tema.estilo([
              s.item,
              !desktop && { flex: 1, minWidth: 44, minHeight: bajo ? 44 : 54 },
              desktop ? s.railIndicator : s.bottomIndicator,
              activo && s.active,
              activo && tema.claro && { backgroundColor: "#FFF5BE", borderColor: tema.colores.acento },
              pressed && { opacity: 0.75 },
            ])}
          >
            <Icono nombre={item.icono} color={activo ? tema.colores.acento : tema.colores.texto} size={desktop ? 26 : 23} />
            {!soloIconos && (
              <Text style={tema.estilo([s.navLabel, activo && { color: D.amarillo }])}>{item.label}</Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
  const user = <UsuarioCabecera usuario={usuario} compacto={compacto} desktop={desktop} abrirPerfil={() => ir("Perfil")} />;
  const campana = (
    <Campana ruta={route.name} onPress={() => ir("Notificaciones")} />
  );
  return (
    <View
      style={tema.estilo([
        s.root,
        {
          paddingTop: insets.top,
          paddingLeft: insets.left,
          paddingRight: insets.right,
          backgroundColor:
            desktop &&
            ["Home", "Chofer", "Cuponera", "Estadisticas"].includes(route.name)
              ? "#080808"
              : D.fondo,
        },
      ])}
    >
      {desktop || !["Home", "Chofer"].includes(route.name) ? (
        <View style={tema.estilo([s.header, !desktop && s.mobileHeader, compacto && s.compactHeader])}>
          {!desktop && !cabeceraSimple && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Volver"
              onPress={volver}
              style={tema.estilo(s.back)}
            >
              <Icono nombre="back" color={tema.color(D.fondo)} size={20} />
            </Pressable>
          )}
          <Pressable
            style={{ flexShrink: 1, minHeight: 44, justifyContent: "center" }}
            onPress={() => ir(items[0].ruta)}
            accessibilityRole="button"
            accessibilityLabel="Ir al panel"
          >
            <Text style={tema.estilo([s.brand, !desktop && { fontSize: 32 }, compacto && { fontSize: 24 }])}>
              logitrak<Text style={tema.estilo(s.dot)}>.</Text>
            </Text>
          </Pressable>
          {desktop && (
            <View
              style={tema.estilo({ flexDirection: "row", alignItems: "center", flexShrink: 1, gap: 16 })}
            >
              {chat && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Volver"
                  onPress={volver}
                  style={tema.estilo(s.back)}
                >
                  <Icono nombre="back" color={tema.color(D.fondo)} size={20} />
                </Pressable>
              )}
              <Text style={tema.estilo(s.page)}>{title}</Text>
            </View>
          )}
          {desktop && (
            <View style={tema.estilo({ flexDirection: "row", alignItems: "center", flexShrink: 1, maxWidth: "38%", gap: 14 })}>
              {campana}
              {user}
            </View>
          )}
          {!desktop && campana}
          {cabeceraSimple && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Abrir mi perfil"
              onPress={() => ir("Perfil")}
              style={tema.estilo(s.avatar)}
            >
              <Icono nombre="person" size={28} color={tema.color(D.fondo)} />
            </Pressable>
          )}
        </View>
      ) : (
        <View style={tema.estilo([s.homeHeader, compacto && s.compactHeader, { flexDirection: "row", alignItems: "center", gap: 8 }])}>
          <View style={tema.estilo({ flex: 1 })}>{user}</View>
          {campana}
        </View>
      )}
      <View style={tema.estilo(s.body)}>
        {desktop && !chat && !tracking && (
          <ScrollView style={s.side} contentContainerStyle={{ alignItems: "center", paddingVertical: 12 }}>
            {nav}
          </ScrollView>
        )}
        <View style={tema.estilo([s.content, conBarra && { paddingBottom: altoBarra }])}>{children}</View>
      </View>
      {conBarra && (
        <View
          onLayout={(e) => setAltoBarra(Math.ceil(e.nativeEvent.layout.height))}
          style={tema.estilo([s.dock, { left: insets.left, right: insets.right, paddingBottom: Math.max(insets.bottom, bajo ? 4 : 20) }])}
        >
          {nav}
        </View>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: D.fondo },
  header: {
    minHeight: 112,
    paddingHorizontal: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 18,
  },
  brand: {
    fontFamily: D.negrita,
    fontSize: 50,
    color: D.texto,
    letterSpacing: -1.6,
  },
  dot: { color: D.amarillo },
  page: { flexShrink: 1, fontFamily: D.cuerpo, color: D.texto, fontSize: 23 },
  user: { flexShrink: 1, flexDirection: "row", alignItems: "center", gap: 22 },
  welcome: {
    fontFamily: D.cuerpo,
    fontSize: 12,
    color: "#FFF",
    lineHeight: 16,
  },
  name: { fontFamily: D.titulo, color: "#FFF", fontSize: 17, lineHeight: 21 },
  role: { fontFamily: D.cuerpo, fontSize: 12, color: "#FFF" },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: RADIOS.imagen,
    backgroundColor: "#C6D9D0",
    borderWidth: 2,
    borderColor: "#7A9690",
    alignItems: "center",
    justifyContent: "center",
  },
  body: { flex: 1, flexDirection: "row", minHeight: 0 },
  content: { flex: 1, minWidth: 0 },
  side: { width: 160, flexGrow: 0, flexShrink: 0 },
  nav: {
    borderWidth: 1,
    borderColor: "#595959",
    backgroundColor: D.superficie,
    borderRadius: RADIOS.navegacion,
    padding: 4,
    gap: 4,
  },
  rail: { paddingVertical: 4, width: 136, alignItems: "stretch" },
  bottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    maxWidth: 440,
    width: "100%",
    padding: 4,
    gap: 0,
    borderRadius: RADIOS.navegacion,
  },
  item: {
    minWidth: 108,
    minHeight: 72,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "column",
    gap: 6,
    borderRadius: RADIOS.navegacion,
  },
  active: {
    backgroundColor: D.seleccion,
    borderColor: D.amarillo,
  },
  railIndicator: { borderLeftWidth: 3, borderColor: "transparent" },
  bottomIndicator: { borderBottomWidth: 3, borderColor: "transparent" },
  navLabel: { maxWidth: "100%", textAlign: "center", fontFamily: D.medio, color: "#DDDDDD", fontSize: 11 },
  dock: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    paddingTop: 8,
    paddingHorizontal: 16,
  },
  mobileHeader: {
    minHeight: 76,
    gap: 8,
    paddingHorizontal: 16,
    justifyContent: "space-between",
  },
  compactHeader: { minHeight: 60, paddingTop: 0, paddingHorizontal: 12, gap: 8 },
  back: {
    backgroundColor: "#FFF",
    borderRadius: RADIOS.boton,
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  homeHeader: {
    minHeight: 112,
    paddingTop: 20,
    paddingHorizontal: 24,
    justifyContent: "center",
  },
});
