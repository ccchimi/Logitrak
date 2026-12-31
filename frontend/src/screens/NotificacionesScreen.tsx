import React, { useEffect, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Accion, Estado, s } from "../components/actividad/Elementos";
import Icono, { type NombreIcono } from "../components/Icono";
import { useConsultaPantalla, type Navegacion } from "../hooks/useConsultaPantalla";
import { useTema } from "../hooks/useTema";
import { obtenerUsuarioSesion } from "../services/authService";
import {
  destinoDeNotificacion, listarNotificaciones, marcarLeidas, suscribirNoLeidas, type Notificacion,
} from "../services/notificacionesService";
import { DISENO as D, RADIOS } from "../theme/diseno";

const iconos: Record<string, NombreIcono> = {
  "chofer.documento_por_vencer": "edit", "envio.mensaje": "mail", "envio.entregado": "check", "envio.asignado": "truck",
  "envio.eliminado_sin_pago": "delete", envio: "box", pago: "wallet", cupon: "ticket", oferta: "truck",
};
const acciones: Record<string, string> = {
  Documentacion: "Ver mi documentación", ChatEnvio: "Abrir chat", DetalleEnvio: "Ver envío", Cuponera: "Ver cupón", Chofer: "Ver ofertas",
};

function agrupar(lista: Notificacion[]) {
  const hoy = new Date();
  const ayer = new Date(hoy);
  ayer.setDate(hoy.getDate() - 1);
  const grupos = new Map<string, Notificacion[]>();
  for (const aviso of lista) {
    const fecha = new Date(aviso.creadaEn);
    let dia = "Hoy";
    if (fecha.toDateString() === ayer.toDateString()) dia = "Ayer";
    else if (fecha.toDateString() !== hoy.toDateString()) {
      dia = fecha.toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });
    }
    if (!grupos.has(dia)) grupos.set(dia, []);
    grupos.get(dia)?.push(aviso);
  }
  return [...grupos];
}

export default function NotificacionesScreen({ navigation }: { navigation: Navegacion }) {
  const tema = useTema();
  const { datos, setDatos, cargar, cargando, error } = useConsultaPantalla(listarNotificaciones, navigation);
  const [guardando, setGuardando] = useState(false);
  const [fallo, setFallo] = useState(false);
  const bloqueo = useRef(false);
  const ocupado = guardando || cargando;
  const rol = obtenerUsuarioSesion()?.rol;

  useEffect(() => {
    if (!datos || ocupado) return;
    return suscribirNoLeidas((n) => {
      if (!bloqueo.current && n !== datos.noLeidas && navigation.isFocused?.() !== false) void cargar();
    });
  }, [datos, ocupado, navigation, cargar]);

  async function leer(id?: number) {
    if (bloqueo.current || cargando) return;
    bloqueo.current = true;
    setGuardando(true);
    setFallo(false);
    try {
      const ok = await marcarLeidas(id === undefined ? undefined : [id]);
      if (!ok) {
        setFallo(true);
        return;
      }
      const ahora = new Date().toISOString();
      setDatos(actual => actual && ({
        noLeidas: id === undefined ? 0 : Math.max(0, actual.noLeidas - 1),
        notificaciones: actual.notificaciones.map(n =>
          !n.leidaEn && (id === undefined || n.id === id) ? { ...n, leidaEn: ahora } : n),
      }));
    } catch {
      setFallo(true);
    } finally {
      bloqueo.current = false;
      setGuardando(false);
    }
  }

  function tarjeta(n: Notificacion) {
    const destino = destinoDeNotificacion({ ...n.datos, tipo: n.tipo }, rol);
    const nueva = !n.leidaEn;
    const accion = acciones[destino.ruta];
    function abrir() {
      if (nueva) void leer(n.id);
      if (accion) navigation.navigate(destino.ruta, destino.params);
    }
    return (
      <View key={n.id} style={[tema.estilo(s.tarjeta), nueva && { borderColor: tema.colores.acento }]}>
        <View style={s.fila}>
          <View style={[est.icono, { backgroundColor: nueva ? D.amarillo : tema.colores.fondo }]}>
            <Icono nombre={iconos[n.tipo] ?? iconos[n.tipo.split(".")[0]] ?? "notifications"}
              color={nueva ? D.fondo : tema.colores.secundario} size={21} />
          </View>
          <Text style={tema.estilo([s.cuerpo, nueva && est.nueva])}>{nueva ? "Sin leer" : "Leída"}</Text>
          <Text style={tema.estilo([s.cuerpo, { marginLeft: "auto" }])}>
            {new Date(n.creadaEn).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}
          </Text>
        </View>
        <Pressable accessible={false} focusable={false} disabled={ocupado || (!nueva && !accion)}
          onPress={abrir} style={({ pressed }) => ({ gap: 6, opacity: pressed ? 0.75 : 1 })}>
          <Text style={tema.estilo([s.titulo, !nueva && { fontFamily: D.medio }])}>{n.titulo}</Text>
          <Text style={tema.estilo(s.cuerpo)}>{n.cuerpo}</Text>
        </Pressable>
        {(accion || nueva) && (
          <View style={s.fila}>
            {accion && <Accion texto={accion} etiqueta={accion + ". " + n.titulo} disabled={ocupado}
              accion={abrir} />}
            {n.tipo === "cupon.acreditado" && n.datos?.envioCodigo && (
              <Accion texto="Ver envío" disabled={ocupado} accion={() => {
                if (nueva) void leer(n.id);
                navigation.navigate("DetalleEnvio", { codigo: n.datos?.envioCodigo });
              }} />
            )}
            {nueva && <Accion texto="Marcar como leída" etiqueta={"Marcar como leída. " + n.titulo}
              accion={() => void leer(n.id)} disabled={ocupado} />}
          </View>
        )}
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: tema.colores.fondo }}
      contentContainerStyle={[s.contenido, { maxWidth: 820 }]}
      refreshControl={<RefreshControl refreshing={cargando && !!datos} enabled={!guardando}
        onRefresh={() => { if (!bloqueo.current) void cargar(); }} tintColor={tema.colores.acento} />}>
      {error && <Estado titulo="No pudimos cargar los avisos" detalle="Revisá tu conexión y volvé a intentar."
        accion={{ texto: "Reintentar", accion: cargar }} />}
      {!error && !datos && <Estado titulo="Cargando notificaciones…" cargando />}
      {datos && <>
          <View style={s.fila}>
            <Text accessibilityLiveRegion="polite" style={tema.estilo([s.titulo, { marginRight: "auto" }])}>
              {datos.noLeidas ? datos.noLeidas + " sin leer" : "Estás al día"}
            </Text>
            {!!datos.noLeidas && <Accion texto="Marcar todas como leídas" accion={() => void leer()} disabled={ocupado} />}
            <Accion texto="Actualizar" accion={cargar} disabled={ocupado} />
          </View>
          {fallo && <Text accessibilityRole="alert" style={[s.cuerpo, { color: tema.colores.error }]}>
            No se pudo guardar la lectura. Volvé a intentarlo.
          </Text>}
          {!datos.notificaciones.length && <Estado icono="notifications" titulo="Todavía no tenés avisos"
            detalle="Acá vas a encontrar novedades sobre tus envíos, pagos y cupones." />}
          {agrupar(datos.notificaciones).map(([dia, avisos]) => (
            <View key={dia} style={{ gap: 12 }}>
              <Text accessibilityRole="header" style={tema.estilo(s.titulo)}>{dia}</Text>
              {avisos.map(tarjeta)}
            </View>
          ))}
        </>}
    </ScrollView>
  );
}

const est = StyleSheet.create({
  icono: { width: 36, height: 36, borderRadius: RADIOS.contenedor, alignItems: "center", justifyContent: "center" },
  nueva: { fontFamily: D.titulo, color: D.amarillo },
});
