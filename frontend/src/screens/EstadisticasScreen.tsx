import React, { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useTema } from "../hooks/useTema";
import { consultarHistorialChofer, obtenerReputacion, type AsignacionRegistro, type ReputacionDetallada } from "../services/asignacionesService";
import { estadisticasChofer, periodos, type Periodo, type ResumenChofer } from "../helpers/estadisticasChofer";
import { formatearARS } from "../helpers/formato";
import { textoPromedio } from "../helpers/valoraciones";
import { PanelAdmin, TextoAdmin } from "../components/admin/ElementosAdmin";
import GraficoEntregas from "../components/chofer/GraficoEntregas";
import Icono, { type NombreIcono } from "../components/Icono";
import { DISENO as D, RADIOS } from "../theme/diseno";

type Lectura = {
  ahora: Date;
  historial: AsignacionRegistro[] | null;
  reputacion: ReputacionDetallada | null;
};

function Control({ texto, accion, activo, ocupado = false }: {
  texto: string; accion: () => void; activo?: boolean; ocupado?: boolean;
}) {
  const { colores: c } = useTema();
  const [foco, enfocar] = useState(false);
  const [sobre, apuntar] = useState(false);
  const borde = sobre || activo ? c.acento : c.borde;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: activo, disabled: ocupado }}
      disabled={ocupado}
      onFocus={() => enfocar(true)} onBlur={() => enfocar(false)}
      onHoverIn={() => apuntar(true)} onHoverOut={() => apuntar(false)}
      onPress={accion}
      style={({ pressed }) => [s.control, {
        backgroundColor: activo ? D.amarillo : c.superficie,
        borderColor: foco ? c.texto : borde,
        opacity: ocupado || pressed ? 0.65 : 1,
      }]}
    >
      <Text style={{ fontFamily: "DMSans_700Bold", fontSize: 14, color: activo ? D.fondo : c.texto }}>{texto}</Text>
    </Pressable>
  );
}

function Indicador({ titulo, valor, nota, icono, destacar }: {
  titulo: string; valor: string | number; nota: string; icono: NombreIcono; destacar?: boolean;
}) {
  const { colores: c } = useTema();
  const { width } = useWindowDimensions();
  const dosColumnas = width >= 560 && width < 1160;
  return (
    <PanelAdmin style={[s.indicador, { flexBasis: dosColumnas ? "45%" : 226 }, destacar ? { borderColor: D.amarillo } : {}]}>
      <View style={s.fila}>
        <Icono nombre={icono} color={c.acento} size={21} />
        <TextoAdmin>{titulo}</TextoAdmin>
      </View>
      <Text style={[s.valor, { color: destacar ? c.acento : c.texto }]}>{valor}</Text>
      <TextoAdmin tipo="muted">{nota}</TextoAdmin>
    </PanelAdmin>
  );
}

function Ofertas({ estados, total }: ResumenChofer) {
  const { colores: c } = useTema();
  const filas = [
    ["Completadas", estados.completada, c.exito],
    ["Aceptadas en curso", estados.aceptada, c.acento],
    ["Pendientes", estados.ofrecida, c.secundario],
    ["Rechazadas", estados.rechazada, c.error],
    ["Vencidas", estados.expirada, c.secundario],
  ] as const;
  return (
    <PanelAdmin style={s.ofertas}>
      <TextoAdmin tipo="heading">Estado de las asignaciones</TextoAdmin>
      <TextoAdmin tipo="muted">Por fecha de creación · {total} registradas</TextoAdmin>
      {filas.map(([nombre, cantidad, color]) => {
        const porcentaje = total ? Math.round(cantidad * 100 / total) : null;
        return (
          <View key={nombre} style={s.estado}>
            <View style={s.fila}>
              <TextoAdmin style={{ flex: 1 }}>{nombre}</TextoAdmin>
              <TextoAdmin style={{ fontFamily: "DMSans_700Bold" }}>{cantidad}{porcentaje !== null && ` · ${porcentaje}%`}</TextoAdmin>
            </View>
            <View style={[s.pista, { backgroundColor: c.borde }]}>
              <View style={[s.pista, { backgroundColor: color, width: `${porcentaje ?? 0}%` }]} />
            </View>
          </View>
        );
      })}
      <TextoAdmin tipo="muted">Las ofertas disponibles que no tomaste pueden quedar fuera del historial.</TextoAdmin>
    </PanelAdmin>
  );
}

export default function EstadisticasScreen() {
  const { colores: c } = useTema();
  const { width } = useWindowDimensions();
  const [dias, seleccionar] = useState<Periodo>(7);
  const [lectura, guardar] = useState<Lectura | null>(null);
  const [cargando, cargar] = useState(true);
  const pendiente = useRef<symbol | null>(null);
  const actualizar = useCallback(async () => {
    if (pendiente.current) return;
    const id = Symbol();
    pendiente.current = id;
    cargar(true);
    const [historial, reputacion] = await Promise.all([
      consultarHistorialChofer().catch(() => null),
      obtenerReputacion().catch(() => null),
    ]);
    if (pendiente.current !== id) return;
    pendiente.current = null;
    guardar({ historial, reputacion, ahora: new Date() });
    cargar(false);
  }, []);
  useFocusEffect(useCallback(() => {
    void actualizar();
    return () => { pendiente.current = null; };
  }, [actualizar]));
  const datos = useMemo(() => lectura?.historial
    ? estadisticasChofer(lectura.historial, dias, lectura.ahora) : null, [lectura, dias]);

  const accion = lectura?.historial && lectura.reputacion ? "Actualizar" : "Reintentar";
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.fondo }} keyboardShouldPersistTaps="handled"
      contentContainerStyle={[s.contenido, width < 768 && { padding: 16, paddingBottom: 40 }]}>
      <View style={s.fila}>
        <View style={s.titulo}>
          <TextoAdmin tipo="eyebrow">PANEL DEL CHOFER</TextoAdmin>
          <Text accessibilityRole="header" style={[s.valor, { color: c.texto }]}>Tu rendimiento</Text>
        </View>
        <Control texto={cargando ? "Actualizando…" : accion}
          accion={actualizar} ocupado={cargando} />
      </View>
      <View style={s.fila}>
        {periodos.map(p => (
          <Control key={p} texto={p === 365 ? "Último año" : `Últimos ${p} días`} activo={dias === p} accion={() => seleccionar(p)} />
        ))}
      </View>
      {cargando && <ActivityIndicator accessibilityLabel="Cargando estadísticas" color={c.acento} />}
      {lectura && !datos && <Text accessibilityRole="alert" style={{ color: c.error }}>No pudimos cargar el historial de viajes.</Text>}
      {datos && (
        <>
          <Text accessibilityLiveRegion="polite" style={{ color: c.secundario, fontFamily: D.medio }}>{datos.rango}</Text>
          {(datos.limitado || datos.sinFecha > 0) && (
            <PanelAdmin style={{ padding: 14, borderColor: c.acento }}>
              <TextoAdmin style={{ color: c.acento, fontFamily: D.titulo }}>Datos parciales</TextoAdmin>
              {datos.limitado && <TextoAdmin>Solo se consultaron las 100 asignaciones más recientes. Puede faltar actividad del período.</TextoAdmin>}
              {datos.sinFecha > 0 && <TextoAdmin>Registros sin fecha válida para alguno de los cálculos · {datos.sinFecha}</TextoAdmin>}
            </PanelAdmin>
          )}
          {!datos.total && !datos.entregas && <TextoAdmin>Sin actividad registrada en los datos disponibles para este período.</TextoAdmin>}
          <View style={s.fila}>
            <Indicador titulo="Ganancias" icono="wallet" destacar valor={formatearARS(datos.ganancias)}
              nota={datos.sinPago ? `Sin importe informado en ${datos.sinPago} entregas` : "ARS · Por viajes completados"} />
            <Indicador titulo="Viajes realizados" icono="truck" valor={datos.entregas} nota="Entregas completadas en el período" />
            <Indicador titulo="Ofertas registradas" icono="box" valor={datos.total} nota="Asignaciones creadas en el período" />
            <Indicador titulo="Cumplimiento" icono="percent" valor={datos.cumplimiento === null ? "—" : `${datos.cumplimiento}%`}
              nota={datos.total ? `${datos.estados.completada} de ${datos.total} asignaciones completadas` : "Sin asignaciones para calcularlo"} />
          </View>
          <View style={s.fila}>
            <GraficoEntregas key={dias + "-" + datos.rango} dias={dias} datos={datos} />
            <Ofertas {...datos} />
          </View>
        </>
      )}
      {lectura && (
        <PanelAdmin style={[s.fila, { padding: 16, justifyContent: "space-between", alignItems: "center" }]}>
          <TextoAdmin>Valoración histórica · Todos los períodos</TextoAdmin>
          <TextoAdmin style={{ color: c.acento, fontFamily: D.titulo }}>
            {lectura.reputacion ? textoPromedio(lectura.reputacion) : "No pudimos cargar tu valoración"}
          </TextoAdmin>
        </PanelAdmin>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  contenido: { padding: 28, paddingBottom: 56, width: "100%", maxWidth: 1380, alignSelf: "center", gap: 16 },
  fila: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  titulo: { flexGrow: 1, flexBasis: 205, gap: 4 },
  control: { minHeight: 44, justifyContent: "center", borderRadius: RADIOS.navegacion, borderWidth: 2, paddingHorizontal: 12, paddingVertical: 8, alignSelf: "center" },
  indicador: { flexGrow: 1, flexShrink: 1, gap: 8, padding: 18, boxShadow: "0 3px 10px rgba(0,0,0,0.06)" },
  valor: { fontFamily: D.titulo, fontSize: 28 },
  ofertas: { flexGrow: 1, flexShrink: 1, flexBasis: 310, padding: 16 },
  estado: { gap: 5 },
  pista: { height: 5, borderRadius: RADIOS.progreso },
});
