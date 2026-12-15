import { useTema } from "../hooks/useTema";
import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { filtros, puedePagar, type Filtro } from "../services/viajesService";
import { obtenerUsuarioSesion } from "../services/authService";
import {
  BannerBoxy,
  BuscadorCanva,
  NoticiasCanva,
} from "../components/PanelCanva";
import CargaLista from "../components/CargaLista";
import Icono from "../components/Icono";
import { DISENO as D, RADIOS } from "../theme/diseno";
import { useViajes } from "../hooks/useViajes";
import TarjetaViaje from "../components/TarjetaViaje";
import Boton from "../components/Boton";
import { puede } from "../services/permisos";

interface Props {
  navigation: {
    navigate: (ruta: "Pago" | "Perfil" | "SolicitudEnvio" | "Historial" | "DetalleEnvio" | "Seguimiento",
      parametros?: Record<string, unknown>) => void;
  };
}

export default function HomeScreen({ navigation }: Props) {
  const tema = useTema();
  const usuario = obtenerUsuarioSesion();
  const { width } = useWindowDimensions();
  const desktop = width >= 900;
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      showsVerticalScrollIndicator={false}
      style={tema.estilo(s.root)}
      contentContainerStyle={[
        s.content,
        !desktop && s.mobileContent,
        desktop && width < 1200 && { paddingRight: 24 },
      ]}
    >
      <BannerBoxy
        nombre={usuario?.nombreCompleto.split(" ")[0] ?? "Usuario"}
        onPress={() => navigation.navigate("SolicitudEnvio")}
      />
      <View
        style={tema.estilo([s.columns, width < 1200 && { flexDirection: "column-reverse" }])}
      >
        <View
          style={tema.estilo(desktop
              ? { width: width < 1200 ? "100%" : "44%" }
              : { display: "none" })}
        >
          <NoticiasCanva />
        </View>
        <ListaEnvios navigation={navigation} />
      </View>
    </ScrollView>
  );
}

function ListaEnvios({ navigation }: Props) {
  const tema = useTema();
  const usuario = obtenerUsuarioSesion();
  const { width } = useWindowDimensions();
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("Todos");
  const [desc, setDesc] = useState(true);
  const panel = useViajes(usuario?.id, filtro, busqueda, desc);
  const { viajes, cargando, error, aviso, verificando, pagar } = panel;
  const filtrando = !!busqueda.trim() || filtro !== "Todos";
  const limpiar = () => { setBusqueda(""); setFiltro("Todos"); };
  return (
    <View style={tema.estilo({ flex: width >= 1200 ? 1 : undefined, minWidth: 0 })}>
      <BuscadorCanva
        value={busqueda}
        onChange={setBusqueda}
        filtroLabel="Limpiar búsqueda y filtros"
        onFilter={limpiar}
      />
      <Text style={tema.estilo(s.hint)}>Buscá por código, origen, destino o chofer.</Text>
      <Filtros filtro={filtro} setFiltro={setFiltro} />
      <View style={tema.estilo([s.listHeader, { flexWrap: "wrap", alignItems: "center" }])}>
        <Text style={tema.estilo(s.listTitle)}>
          Envíos{filtro !== "Todos" ? ` · ${filtro}` : ""}
        </Text>
        <Pressable
          accessibilityRole="button"
          style={s.history}
          onPress={() => setDesc(!desc)}
        >
          <Text style={tema.estilo(s.link)}>{desc ? "Más recientes ↓" : "Más antiguos ↑"}</Text>
        </Pressable>
      </View>
      {aviso ? <Text accessibilityRole="alert" style={tema.estilo(s.empty)}>{aviso}</Text> : null}
      {viajes.map(v => {
        const { codigo } = v.envio;
        const seguimiento = ["Buscando chofer", "Chofer asignado", "En viaje", "Entregado"].includes(v.estado);
        return (
          <TarjetaViaje key={codigo} viaje={v}
            onPress={() => navigation.navigate("DetalleEnvio", { codigo })}
            onVerMapa={seguimiento ? () => navigation.navigate("Seguimiento", {
              envioCodigo: codigo, referencia: codigo,
            }) : undefined}
            verificando={verificando === codigo}
            bloqueado={!!verificando || cargando}
            onPagar={puedePagar(v, usuario?.id) ? () => void pagar(codigo, e =>
              navigation.navigate("Pago", {
                envioCodigo: codigo, monto: e.precio, moneda: e.moneda,
                seguimiento: {
                  envioCodigo: codigo, referencia: codigo, origen: e.origen, destino: e.destino,
                  producto: e.descripcionCarga, vehiculo: e.vehiculoNombre, precio: e.precio,
                },
              })) : undefined}
          />
        );
      })}
      <PieLista panel={panel} filtrando={filtrando} limpiar={limpiar} navigation={navigation} />
      {viajes.some(v => v.estado === "Buscando chofer") && !error && (
        <Text style={tema.estilo(s.hint)}>La búsqueda de chofer se actualiza automáticamente.</Text>
      )}
      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate("Historial")}
        style={tema.estilo(s.history)}
      >
        <Text style={tema.estilo(s.link)}>Ver historial completo</Text>
      </Pressable>
      {puede("envios.ver_todos") && !cargando && !error && (
        <View style={tema.estilo(s.metrics)}>
          <Text style={tema.estilo(s.rowTitle)}>Resumen de envíos visibles</Text>
          <Text style={tema.estilo(s.empty)}>
            {viajes.length} envíos ·{" "}
            {viajes.filter((v) => v.estado === "En viaje").length} en viaje ·{" "}
            {viajes.filter((v) => v.estado === "Entregado").length} entregados
          </Text>
          <Pressable onPress={() => navigation.navigate("Perfil")}>
            <Text style={tema.estilo(s.link)}>Administrar cuenta</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function Filtros({ filtro, setFiltro }: { filtro: Filtro; setFiltro: (f: Filtro) => void }) {
  const tema = useTema();
  return (
    <View
      accessibilityLabel="Filtrar envíos por estado"
      style={tema.estilo(s.filters)}
    >
      {filtros.map((f) => (
        <Pressable
          key={f}
          accessibilityRole="button"
          aria-pressed={filtro === f}
          accessibilityState={{ selected: filtro === f }}
          onPress={() => setFiltro(f)}
          style={({ pressed }) => [
            tema.estilo(s.chip),
            filtro === f && { borderColor: tema.colores.acento, backgroundColor: tema.claro ? "#FFF6CA" : D.seleccion },
            pressed && { opacity: 0.75 },
          ]}
        >
          <Text style={tema.estilo([s.chipText, filtro === f && { color: D.amarillo }])}>
            {f}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function PieLista({ panel, filtrando, limpiar, navigation }: Props & {
  panel: ReturnType<typeof useViajes>;
  filtrando: boolean;
  limpiar: () => void;
}) {
  const tema = useTema();
  const { cargando, error, reintentar, verificando, mas, cargarMas, viajes, aviso } = panel;
  if (cargando) return <CargaLista />;
  if (error) return (
    <View>
      <Text accessibilityRole="alert" style={tema.estilo(s.empty)}>{error}</Text>
      <Boton texto="Reintentar" onPress={reintentar} disabled={!!verificando} />
    </View>
  );
  if (mas) return <Boton texto="Cargar más envíos" secundario onPress={cargarMas} disabled={!!verificando} />;
  if (viajes.length || aviso) return null;
  return (
    <View style={tema.estilo(s.emptyCard)}>
      <Icono nombre="box" color={tema.color(D.amarillo)} size={32} />
      <Text style={tema.estilo(s.rowTitle)}>
        {filtrando
          ? "No encontramos envíos"
          : "Tus envíos empiezan acá"}
      </Text>
      <Text style={tema.estilo(s.empty)}>
        {filtrando
          ? "Probá con otro destino o cambiá los filtros."
          : "Cotizá tu primer envío con Boxy y seguí cada etapa desde tu panel."}
      </Text>
      <Pressable
        accessibilityRole="button"
        style={tema.estilo(s.history)}
        onPress={() =>
          filtrando
            ? limpiar()
            : navigation.navigate("SolicitudEnvio")
        }
      >
        <Text style={tema.estilo(s.link)}>
          {filtrando
            ? "Limpiar búsqueda y filtros"
            : "Cotizar un envío"}
        </Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  chip: {
    maxWidth: "100%",
    minHeight: 44,
    paddingHorizontal: 12,
    justifyContent: "center",
    borderRadius: RADIOS.navegacion,
    borderWidth: 1,
    borderColor: "#647166",
  },
  chipText: { fontFamily: D.medio, color: D.secundario, fontSize: 13, flexShrink: 1 },
  hint: { fontFamily: D.cuerpo, fontSize: 13, color: D.secundario, marginBottom: 12 },
  emptyCard: {
    padding: 24,
    borderRadius: RADIOS.tarjeta,
    borderWidth: 1,
    borderColor: D.borde,
    gap: 12,
    backgroundColor: "#292929",
  },
  root: { flex: 1, backgroundColor: D.fondo },
  content: { padding: 20, paddingRight: 46, paddingBottom: 60 },
  mobileContent: { padding: 20, paddingTop: 0, paddingBottom: 32 },
  columns: { flexDirection: "row", gap: 26 },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 10,
  },
  listTitle: { color: "#FFF", fontFamily: D.titulo, fontSize: 14 },
  rowTitle: { color: "#FFF", fontFamily: D.medio, fontSize: 13 },
  empty: {
    fontFamily: D.cuerpo,
    color: D.secundario,
    fontSize: 13,
    paddingVertical: 20,
  },
  history: { paddingVertical: 16 },
  link: { fontFamily: D.cuerpo, fontSize: 14, color: D.amarillo },
  metrics: {
    padding: 22,
    marginTop: 26,
    backgroundColor: D.superficie,
    borderRadius: RADIOS.tarjeta,
  },
});
