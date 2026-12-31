import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { usePanelAdmin } from "../hooks/usePanelAdmin";
import { useTema } from "../hooks/useTema";
import { fechaHoraAdmin } from "../helpers/panelAdmin";
import {
  ChipAdmin,
  ErrorAdmin,
  EstadoAdmin,
  PanelAdmin,
  SinPermisoAdmin,
  TextoAdmin,
} from "../components/admin/ElementosAdmin";
import IndicadoresAdmin from "../components/admin/IndicadoresAdmin";
import { obtenerUsuarioSesion } from "../services/api";
import GraficosAdmin from "../components/admin/GraficosAdmin";
import BoxyMark from "../components/BoxyMark";
import Boton from "../components/Boton";
import CargaLista from "../components/CargaLista";
import { puede } from "../services/permisos";
import DevolucionesPendientes from "../components/admin/DevolucionesPendientes";
import ArrepentimientosPendientes from "../components/admin/ArrepentimientosPendientes";
import LiquidacionesPorPagar from "../components/admin/LiquidacionesPorPagar";
import AuditoriaFinanciera from '../components/admin/AuditoriaFinanciera';
import SimuladorMargen from "../components/admin/SimuladorMargen";
import TarifasAdmin from "../components/admin/TarifasAdmin";
import DocumentacionPorRevisar from "../components/admin/DocumentacionPorRevisar";

export default function AdminDashboardScreen(props: any) {
  return puede("envios.ver_todos") ? (
    <Dashboard {...props} />
  ) : (
    <SinPermisoAdmin {...props} />
  );
}
function Dashboard({ navigation }: any) {
  const tema = useTema(),
    { width } = useWindowDimensions();
  const [dias, setDias] = useState(7);
  const { panel, recientes, errorRecientes, cargando, error, cargar } = usePanelAdmin(navigation, dias);
  const ir = (estado = "todos", extra = {}) =>
    navigation.navigate("TodosPedidos", { estado, ...extra });
  const nombre = obtenerUsuarioSesion()?.nombreCompleto?.trim().split(/\s+/)[0];
  const [version, setVersion] = useState(0);
  const usuarios = puede("usuarios.listar");
  const finanzas = puede("pagos.gestionar");
  const documentos = puede("choferes.ver_documentos");
  const solicitudes = puede("soporte.atender");
  const recuperar = usuarios && puede("usuarios.restablecer_contrasena");
  const actualizar = () => {
    setVersion((v) => v + 1);
    void cargar();
  };
  return (
    <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
      style={{ flex: 1, backgroundColor: tema.colores.fondo }}
      contentContainerStyle={[
        s.content,
        width < 900 && { padding: 16, paddingBottom: 32 },
      ]}
    >
      <View style={s.header}>
        <BoxyMark size={width < 600 ? 56 : 76} />
        <View style={{ flex: 1, minWidth: 210, gap: 7 }}>
          <TextoAdmin tipo="eyebrow">CENTRO DE CONTROL</TextoAdmin>
          <TextoAdmin tipo="title">{nombre ? `Hola, ${nombre}` : "Panel del equipo"}</TextoAdmin>
          <TextoAdmin tipo="muted">
            Consultá los envíos y revisá las tareas pendientes.
          </TextoAdmin>
        </View>
        <View style={s.actions}>
          <Boton
            texto="Actualizar"
            secundario
            ocupado={cargando}
            onPress={actualizar}
          />
          <Boton
            texto="Nuevo pedido"
            icono="box"
            onPress={() => navigation.navigate("SolicitudEnvio")}
          />
        </View>
      </View>
      <View style={s.actions}>
        <Boton
          texto="Todos los pedidos"
          icono="search"
          secundario
          onPress={() => ir()}
        />
        {usuarios && <Boton
          texto="Todos los usuarios"
          icono="person"
          secundario
          onPress={() => navigation.navigate("UsuariosAdmin")}
        />}
      </View>
      <TextoAdmin tipo="muted">
        {panel
          ? `Datos del servidor · ${fechaHoraAdmin(panel.generadoEn)}`
          : "Las estadísticas se consultan con tu sesión administrativa."}
      </TextoAdmin>
      {error ? (
        <ErrorAdmin error={error} reintentar={cargar} />
      ) : cargando && !panel ? (
        <CargaLista />
      ) : (
        panel && (
          <>
            <IndicadoresAdmin panel={panel} ir={ir} />
            <View style={s.actions}>
              <TextoAdmin tipo="heading">Actividad y entregas</TextoAdmin>
              {[7, 30].map((n) => (
                <ChipAdmin key={n} texto={`${n} días`} activo={dias === n} onPress={() => setDias(n)} />
              ))}
            </View>
            <GraficosAdmin serie={panel.serie} distribucion={panel.distribucion} dias={panel.dias} />
            <PanelAdmin>
              <TextoAdmin tipo="heading">Pedidos recientes</TextoAdmin>
              <TextoAdmin tipo="muted">
                Últimas creaciones y su estado actual.
              </TextoAdmin>
              {errorRecientes ? (
                <Boton texto="Reintentar carga de pedidos recientes" secundario ocupado={cargando} onPress={cargar} />
              ) : recientes.length === 0 ? (
                <TextoAdmin>No hay pedidos para mostrar.</TextoAdmin>
              ) : (
                recientes.map((p) => (
                  <View
                    key={p.id}
                    style={{
                      flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12,
                      paddingVertical: 10,
                      borderBottomWidth: 1,
                      borderColor: tema.colores.borde,
                    }}
                  >
                    <TextoAdmin style={{ flexGrow: 1 }}>{p.codigo}</TextoAdmin>
                    <EstadoAdmin estado={p.estado} />
                    <TextoAdmin tipo="muted">
                      {fechaHoraAdmin(p.creadoEn)}
                    </TextoAdmin>
                    <Boton
                      texto={`Ver ${p.codigo}`}
                      secundario
                      onPress={() =>
                        navigation.navigate("DetalleEnvio", {
                          codigo: p.codigo,
                        })
                      }
                    />
                  </View>
                ))
              )}
              <Boton
                texto="Ver todos los pedidos"
                secundario
                onPress={() => ir()}
              />
            </PanelAdmin>
          </>
        )
      )}
      {finanzas && (
        <>
          <TextoAdmin tipo="heading">Gestión financiera</TextoAdmin>
          <LiquidacionesPorPagar navigation={navigation} version={version} />
          <DevolucionesPendientes navigation={navigation} version={version} />
          <SimuladorMargen />
          <TarifasAdmin />
          <AuditoriaFinanciera key={version} />
        </>
      )}
      {(solicitudes || usuarios || documentos) && <TextoAdmin tipo="heading">Solicitudes administrativas</TextoAdmin>}
      {documentos && <DocumentacionPorRevisar navigation={navigation} version={version} />}
      {solicitudes && <ArrepentimientosPendientes navigation={navigation} version={version} />}
      {solicitudes && (
        <PanelAdmin>
          <TextoAdmin tipo="heading">Consultas de soporte</TextoAdmin>
          <TextoAdmin tipo="muted">
            Respondé las consultas escaladas, incluidos los pedidos para recuperar una cuenta.
          </TextoAdmin>
          <Boton texto="Ver consultas" icono="help" secundario onPress={() => navigation.navigate("Soporte")} />
        </PanelAdmin>
      )}
      {usuarios && (
        <PanelAdmin>
          <TextoAdmin tipo="heading">{recuperar ? "Usuarios y recuperación de cuentas" : "Gestión de usuarios"}</TextoAdmin>
          <TextoAdmin tipo="muted">
            {recuperar ? "Buscá la cuenta y elegí Contraseña temporal cuando esté disponible." : "Consultá las cuentas por nombre, rol o fecha de alta."}
          </TextoAdmin>
          <Boton texto="Buscar usuario" icono="person" secundario onPress={() => navigation.navigate("UsuariosAdmin")} />
        </PanelAdmin>
      )}
    </ScrollView>
  );
}
const s = StyleSheet.create({
  content: {
    padding: 24,
    paddingRight: 36,
    paddingBottom: 60,
    gap: 22,
    width: "100%",
    maxWidth: 1560,
    alignSelf: "center",
  },
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 20,
  },
  actions: {
    maxWidth: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
  },
});
