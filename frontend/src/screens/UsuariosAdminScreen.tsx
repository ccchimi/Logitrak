import React, { useCallback, useState } from "react";
import { ScrollView, View, useWindowDimensions } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { obtenerUsuarioSesion } from "../services/api";
import {
  FILTROS_USUARIOS,
  FiltrosUsuariosAdmin,
  ListaUsuariosAdmin,
  obtenerUsuariosAdmin,
  UsuarioAdmin,
} from "../services/usuariosAdminService";
import { accionesSobreUsuario, errorFechas, fechaHoraAdmin } from "../helpers/panelAdmin";
import { useTema } from "../hooks/useTema";
import { ChipAdmin, MetricaAdmin, PanelAdmin, SinPermisoAdmin, TextoAdmin } from "../components/admin/ElementosAdmin";
import SelectorAdmin from "../components/admin/SelectorAdmin";
import { CampoFiltro, estilosListado as s, Paginacion } from "../components/admin/Listado";
import ListaUsuarios from "../components/admin/ListaUsuarios";
import Boton from "../components/Boton";
import CargaLista from "../components/CargaLista";
import Desplegable from "../components/Desplegable";
import { puede } from "../services/permisos";
import CambiarRolModal from "../components/admin/CambiarRolModal";
import EditarUsuarioModal from "../components/admin/EditarUsuarioModal";
import ContrasenaTemporalModal from "../components/admin/ContrasenaTemporalModal";
import { ToastStack, useToasts } from "../components/Toasts";

const ICONO_METRICA: Record<string, "truck" | "group"> = { chofer: "truck", todos: "group" };

const METRICAS = [
  ["todos", "Usuarios registrados", "total", "Todas las cuentas de la aplicación"],
  ["cliente", "Clientes", "clientes", "Cuentas con rol de cliente"],
  ["chofer", "Choferes", "choferes", "Cuentas con rol de chofer"],
  ["soporte", "Soporte", "soporte", "Cuentas de atención al cliente"],
  ["admin", "Administradores", "administradores", "Cuentas con acceso administrativo"],
] as const;

const CHIPS_ROL = [
  ["todos", "Todos"],
  ["cliente", "Clientes"],
  ["chofer", "Choferes"],
  ["soporte", "Soporte"],
  ["admin", "Administradores"],
] as const;

const ORDENES = [
  { valor: "recientes", texto: "Más recientes" },
  { valor: "antiguos", texto: "Más antiguos" },
  { valor: "nombre_az", texto: "Nombre · A a Z" },
  { valor: "nombre_za", texto: "Nombre · Z a A" },
];

export default function UsuariosAdminScreen(props: any) {
  return puede("usuarios.listar") ? <Usuarios /> : <SinPermisoAdmin {...props} />;
}

function Usuarios() {
  const tema = useTema();
  const scroll = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const inicio = React.useRef(0);
  const { width } = useWindowDimensions();
  const [filtros, setFiltros] = useState<FiltrosUsuariosAdmin>(FILTROS_USUARIOS);
  const [pagina, setPagina] = useState(1);
  const [cantidad, setCantidad] = useState("25");
  const [version, setVersion] = useState(0);
  const [avanzados, setAvanzados] = useState(width >= 900);
  const [datos, setDatos] = useState<ListaUsuariosAdmin | null>(null);
  const [editando, setEditando] = useState<UsuarioAdmin | null>(null);
  const [editandoDatos, setEditandoDatos] = useState<UsuarioAdmin | null>(null);
  const [recuperando, setRecuperando] = useState<UsuarioAdmin | null>(null);
  const { toasts, mostrar, cerrar } = useToasts();
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [actualizado, setActualizado] = useState("");

  const cobertura = puede("usuarios.ver_auditoria") ? datos?.resumen.segundoFactor : undefined;
  const yo = obtenerUsuarioSesion()?.id;
  const permisos = {
    cambiarRol: puede("usuarios.cambiar_rol"),
    editar: puede("usuarios.editar"),
    restablecerContrasena: puede("usuarios.restablecer_contrasena"),
  };
  const acciones = (u: UsuarioAdmin) => accionesSobreUsuario(u, yo, permisos);

  const fechaError = errorFechas(filtros);
  const actualizar = () => setVersion((v) => v + 1);

  useFocusEffect(
    useCallback(() => {
      let vigente = true;

      setError("");
      setCargando(!fechaError);
      if (fechaError)
        return () => {
          vigente = false;
        };
      const temporizador = setTimeout(async () => {
        try {
          const respuesta = await obtenerUsuariosAdmin(filtros, pagina, Number(cantidad));
          if (vigente) {
            if (pagina > Math.max(1, respuesta.paginas)) {
              setPagina(Math.max(1, respuesta.paginas));
              return;
            }
            setDatos(respuesta);
            setActualizado(new Date().toISOString());
          }
        } catch (e) {
          if (vigente) setError(e instanceof Error ? e.message : "No pudimos consultar los usuarios.");
        } finally {
          if (vigente) setCargando(false);
        }
      }, 300);
      return () => {
        vigente = false;
        clearTimeout(temporizador);
      };
    }, [filtros, pagina, cantidad, version, fechaError]),
  );

  function cambiar<K extends keyof FiltrosUsuariosAdmin>(clave: K, valor: FiltrosUsuariosAdmin[K]) {
    setFiltros((f) => ({ ...f, [clave]: valor }));
    setPagina(1);
  }
  const restablecer = () => {
    setFiltros({ ...FILTROS_USUARIOS });
    setPagina(1);
  };
  const hayFiltros = (Object.keys(FILTROS_USUARIOS) as (keyof FiltrosUsuariosAdmin)[]).some(
    (k) => filtros[k] !== FILTROS_USUARIOS[k],
  );
  const campoFecha = (clave: "desde" | "hasta", etiqueta: string) => (
    <CampoFiltro
      etiqueta={etiqueta}
      valor={filtros[clave]}
      placeholder="AAAA-MM-DD"
      onChange={(v) => cambiar(clave, v)}
      maxLength={10}
      autoCorrect={false}
      estilo={{ flexGrow: 1, flexBasis: 170, minWidth: 145 }}
    />
  );

  const vaciaLista = (d: ListaUsuariosAdmin) => (
    <PanelAdmin>
      <TextoAdmin tipo="heading">{d.resumen.total ? "Sin coincidencias" : "Todavía no hay usuarios"}</TextoAdmin>
      <TextoAdmin>
        {d.resumen.total
          ? "Probá otro nombre o ajustá los filtros para encontrar la cuenta."
          : "Las cuentas aparecerán acá cuando se registren en Logitrak."}
      </TextoAdmin>
      {hayFiltros && <Boton texto="Restablecer filtros" secundario onPress={restablecer} />}
    </PanelAdmin>
  );

  const resultados = () => {
    if (fechaError) return null;
    if (error) {
      return (
        <PanelAdmin>
          <TextoAdmin tipo="heading">No pudimos cargar los usuarios</TextoAdmin>
          <TextoAdmin>{error}</TextoAdmin>
          <Boton texto="Reintentar" secundario onPress={actualizar} />
        </PanelAdmin>
      );
    }
    if (cargando) return <CargaLista etiqueta="Cargando usuarios" />;
    if (!datos) return null;
    const encontrados = datos.total === 1 ? "usuario encontrado" : "usuarios encontrados";
    return (
      <>
        <View accessibilityLiveRegion="polite" style={{ gap: 5 }}>
          <TextoAdmin tipo="heading">
            {datos.total} {encontrados}
            {hayFiltros ? ` de ${datos.resumen.total} registrados` : ""}
          </TextoAdmin>
          <TextoAdmin tipo="muted">Actualizado: {fechaHoraAdmin(actualizado)}</TextoAdmin>
        </View>
        {datos.usuarios.length === 0 ? (
          vaciaLista(datos)
        ) : (
          <ListaUsuarios
            usuarios={datos.usuarios}
            ancho={width >= 1650}
            acciones={acciones}
            onEditarDatos={setEditandoDatos}
            onCambiarRol={setEditando}
            onContrasenaTemporal={setRecuperando}
          />
        )}
        <Paginacion
          pagina={datos.pagina}
          paginas={datos.paginas}
          total={datos.total}
          cantidad={cantidad}
          etiquetaCantidad="Usuarios por página"
          onPagina={(n) => {
            scroll.current?.scrollTo({ y: inicio.current, animated: false });
            setPagina(n);
          }}
          onCantidad={(v) => {
            scroll.current?.scrollTo({ y: inicio.current, animated: false });
            setCantidad(v);
            setPagina(1);
          }}
        />
      </>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        ref={scroll} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
        style={{ flex: 1, backgroundColor: tema.colores.fondo }}
        contentContainerStyle={[s.content, width < 900 && { padding: 16, paddingBottom: 32 }]}
      >
        <View style={s.row}>
          <View style={{ flex: 1, minWidth: 200, gap: 6 }}>
            <TextoAdmin tipo="eyebrow">COMUNIDAD LOGITRAK</TextoAdmin>
            <TextoAdmin tipo="title">Todos los usuarios</TextoAdmin>
            <TextoAdmin tipo="muted">Encontrá cada cuenta registrada: clientes, choferes, soporte y administradores.</TextoAdmin>
          </View>
          <Boton texto="Actualizar" secundario disabled={!!fechaError} ocupado={cargando} onPress={actualizar} />
        </View>
        <View style={s.row}>
          {METRICAS.map(([rol, titulo, clave, nota]) => (
            <MetricaAdmin
              key={rol}
              style={width < 700 ? { flexBasis: 140, padding: 14 } : undefined}
              titulo={titulo}
              valor={datos?.resumen[clave] ?? "—"}
              nota={nota}
              icono={ICONO_METRICA[rol] ?? "person"}
              destacado={filtros.rol === rol}
              onPress={() => cambiar("rol", rol)}
            />
          ))}
        </View>
        {cobertura && (
          <PanelAdmin>
            <TextoAdmin tipo="heading">Verificación en dos pasos del equipo</TextoAdmin>
            <TextoAdmin tipo="muted">
              {cobertura.activas} de {cobertura.total} cuentas de administración y soporte protegidas.
              {cobertura.activas < cobertura.total
                ? " Pendientes de activación: " + (cobertura.total - cobertura.activas) + ". Se activa desde Mi Perfil."
                : " Todas las cuentas del equipo la tienen activa."}
            </TextoAdmin>
          </PanelAdmin>
        )}
        <PanelAdmin>
          <View style={s.row}>
            <CampoFiltro
              etiqueta="Buscar usuarios"
              valor={filtros.busqueda}
              placeholder="Nombre, usuario, ID, código, email o teléfono"
              onChange={(v) => cambiar("busqueda", v)}
              maxLength={120}
              autoCorrect={false}
              estilo={{ flexGrow: 1, flexBasis: 360, minWidth: 145 }}
            />
            <Boton texto="Limpiar filtros" secundario disabled={!hayFiltros} onPress={restablecer} />
          </View>
          <View style={s.row}>
            {CHIPS_ROL.map(([rol, texto]) => (
              <ChipAdmin key={rol} texto={texto} activo={filtros.rol === rol} onPress={() => cambiar("rol", rol)} />
            ))}
          </View>
          <Boton
            texto={avanzados ? "Ocultar fecha de alta y orden" : "Fecha de alta y orden"}
            icono="filter"
            secundario
            onPress={() => setAvanzados((v) => !v)}
          />
          {!avanzados && (filtros.desde || filtros.hasta || filtros.orden !== "recientes") && (
            <TextoAdmin tipo="muted">
              {filtros.desde && `Desde ${filtros.desde} · `}{filtros.hasta && `Hasta ${filtros.hasta} · `}
              {ORDENES.find((o) => o.valor === filtros.orden)?.texto}
            </TextoAdmin>
          )}
          <Desplegable visible={avanzados}>
            <View style={s.row}>
              {campoFecha("desde", "Registrados desde")}
              {campoFecha("hasta", "Registrados hasta")}
              <SelectorAdmin
                etiqueta="Ordenar por"
                valor={filtros.orden}
                opciones={ORDENES}
                onChange={(v) => cambiar("orden", v as FiltrosUsuariosAdmin["orden"])}
              />
            </View>
          </Desplegable>
          <TextoAdmin tipo="muted">
            La búsqueda abarca todas las cuentas, incluso sin pedidos. Los filtros se combinan. Fechas de alta en horario
            de Argentina.
          </TextoAdmin>
          <TextoAdmin tipo="muted">
            El email y el teléfono están disponibles para las cuentas de chofer que los hayan registrado.
          </TextoAdmin>
          {!!fechaError && <TextoAdmin style={{ color: tema.colores.error }}>{fechaError}</TextoAdmin>}
        </PanelAdmin>
        <View style={{ gap: 16 }} onLayout={(e) => { inicio.current = e.nativeEvent.layout.y; }}>{resultados()}</View>
        <ContrasenaTemporalModal key={recuperando?.id ?? "cerradoContrasenaTemporal"} usuario={recuperando} onCerrar={() => setRecuperando(null)} />
        <CambiarRolModal key={editando?.id ?? "cerradoCambiarRol"}
          usuario={editando}
          onCerrar={() => setEditando(null)}
          onCambiado={() => {
            setEditando(null);
            actualizar();
          }}
        />
        <EditarUsuarioModal key={editandoDatos?.id ?? "cerradoEditarUsuario"}
          usuario={editandoDatos}
          puedeCambiarRol={!!editandoDatos && acciones(editandoDatos).cambiarRol}
          onCerrar={() => setEditandoDatos(null)}
          onGuardado={(mensaje) => {
            setEditandoDatos(null);
            mostrar("exito", "Datos actualizados", mensaje);
            actualizar();
          }}
          onCambiarRol={(u) => {
            setEditandoDatos(null);
            setEditando(u);
          }}
        />
      </ScrollView>
      <ToastStack toasts={toasts} onCerrar={cerrar} />
    </View>
  );
}
