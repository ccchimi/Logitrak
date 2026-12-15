import { RADIOS } from "../../theme/diseno";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { useTema } from "../../hooks/useTema";
import Boton from "../Boton";
import Desplegable from "../Desplegable";
import Icono, { type NombreIcono } from "../Icono";
import { PanelAdmin, TextoAdmin } from "./ElementosAdmin";

type Navegacion = { addListener: (evento: "focus" | "blur", accion: () => void) => () => void };

export function usePendientes<T>(navigation: Navegacion, version: number, consultar: () => Promise<T | null>) {
  const [datos, setDatos] = useState<T | null>(null);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState("");
  const [abierto, setAbierto] = useState(false);
  const solicitud = useRef(0);
  const invalidarSolicitud = useCallback(() => { solicitud.current++; }, []);
  const cargar = useCallback(async () => {
    const id = ++solicitud.current;
    setCargando(true);
    setMensaje("");
    const respuesta = await consultar().catch(() => null);
    if (solicitud.current === id) {
      setDatos(respuesta);
      setCargando(false);
    }
  }, [consultar]);
  useEffect(() => {
    const inicial = setTimeout(cargar, 0);
    const foco = navigation.addListener("focus", cargar);
    const salir = navigation.addListener("blur", () => setAbierto(false));
    return () => {
      clearTimeout(inicial);
      invalidarSolicitud();
      foco();
      salir();
    };
  }, [navigation, version, cargar, invalidarSolicitud]);

  function confirmar(actualizar: (anterior: T) => T, texto: string) {
    solicitud.current++;
    setCargando(false);
    setDatos((anterior) => anterior && actualizar(anterior));
    setMensaje(texto);
  }
  return { datos, confirmar, panel: { cargando, error: datos === null, cargar, abierto, setAbierto, mensaje } };
}

type Props = ReturnType<typeof usePendientes>["panel"] & {
  titulo: string;
  cantidad: number;
  icono: NombreIcono;
  resumen?: string;
};

export default function PanelPendientes(p: React.PropsWithChildren<Props>) {
  const { colores } = useTema();
  const [hover, setHover] = useState(false);
  const [foco, setFoco] = useState(false);
  let estado = "Sin pendientes";
  if (p.cargando) estado = "Consultando…";
  else if (p.error) estado = "Consulta fallida";
  else if (p.cantidad) estado = [p.cantidad + " en lista", p.resumen].filter(Boolean).join(" · ");
  const habilitado = !p.cargando && !p.error && p.cantidad > 0;
  return (
    <PanelAdmin style={{ padding: 14 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${p.titulo}. ${estado}`}
        accessibilityState={{ expanded: habilitado && p.abierto, disabled: !habilitado, busy: p.cargando }}
        disabled={!habilitado}
        onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)}
        onFocus={() => setFoco(true)} onBlur={() => setFoco(false)}
        onPress={() => {
          p.setAbierto(!p.abierto);
        }}
        style={({ pressed }) => ({
          flexDirection: "row", alignItems: "center", gap: 12, padding: 10, borderRadius: RADIOS.tarjeta,
          borderWidth: 1, borderColor: foco ? colores.acento : "transparent",
          backgroundColor: hover && habilitado ? colores.campo : "transparent", opacity: pressed ? 0.75 : 1,
        })}
      >
        <Icono nombre={p.icono} color={colores.acento} />
        <View style={{ flex: 1 }}>
          <TextoAdmin tipo="heading">{p.titulo}</TextoAdmin>
          <TextoAdmin tipo="muted">{estado}</TextoAdmin>
        </View>
        {habilitado && <TextoAdmin>{p.abierto ? "Ocultar" : "Ver"}</TextoAdmin>}
      </Pressable>
      {!!p.mensaje && <View accessibilityLiveRegion="polite"><TextoAdmin style={{ color: colores.exito }}>{p.mensaje}</TextoAdmin></View>}
      {!p.cargando && p.error && <Boton texto="Reintentar" secundario onPress={p.cargar} />}
      <Desplegable visible={habilitado && p.abierto} style={{ gap: 10 }}>{p.children}</Desplegable>
    </PanelAdmin>
  );
}
