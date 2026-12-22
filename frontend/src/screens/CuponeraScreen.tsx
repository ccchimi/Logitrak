import { RADIOS } from "../theme/diseno";
import React, { useEffect, useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { Accion, Estado, s } from "../components/actividad/Elementos";
import TarjetaCupon from "../components/actividad/TarjetaCupon";
import Icono from "../components/Icono";
import Transicion from "../components/Transicion";
import { estadoDeCupon, venceProntoCupon } from "../helpers/cupones";
import { useConsultaPantalla, type Navegacion } from "../hooks/useConsultaPantalla";
import { useTema } from "../hooks/useTema";
import { listarCupones, type Cupon } from "../services/cuponesService";
import { CIERRE_TECLADO } from "../constants/teclado";

const filtros = { activo: "Disponibles", pronto: "Por vencer", usado: "Utilizados", vencido: "Vencidos", todos: "Todos" };
type Filtro = keyof typeof filtros;
const normalizar = (valor: string) => valor.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

type Props = { navigation: Navegacion; route?: { params?: { cuponCodigo?: string } } };

export default function CuponeraScreen({ navigation, route }: Props) {
  const codigo = route?.params?.cuponCodigo ?? "";
  return <Cuponera key={codigo} codigo={codigo} navigation={navigation} />;
}

function Cuponera({ navigation, codigo }: Props & { codigo: string }) {
  const tema = useTema();
  const { datos, error, cargar, cargando } = useConsultaPantalla(listarCupones, navigation);
  const [busqueda, setBusqueda] = useState(codigo);
  const [filtro, setFiltro] = useState<Filtro>(codigo ? "todos" : "activo");
  const [foco, setFoco] = useState(false);
  const [doble, setDoble] = useState(false);
  const [, actualizarFecha] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => actualizarFecha(n => n + 1), 60000);
    return () => clearInterval(timer);
  }, []);

  const termino = normalizar(busqueda);
  const visibles = datos?.filter(c =>
    (filtro === "todos" || (filtro === "pronto" ? venceProntoCupon(c) : estadoDeCupon(c) === filtro)) &&
    normalizar(c.codigo + " " + c.motivo + " " + c.descuentoPct + "%").includes(termino),
  ) ?? [];
  function usar(c: Cupon) {
    if (estadoDeCupon(c) !== "activo") {
      void cargar();
      return;
    }
    navigation.navigate("SolicitudEnvio", { cuponCodigo: c.codigo });
  }

  function contenido() {
    if (error) return <Estado titulo="No pudimos cargar tus cupones" detalle="Revisá tu conexión y volvé a intentar."
      accion={{ texto: "Reintentar", accion: cargar }} />;
    if (!datos) return <Estado titulo="Cargando cupones…" cargando />;
    if (!datos.length) return <Estado icono="ticket" titulo="Todavía no tenés cupones"
      detalle="Cuando recibas un descuento, vas a poder elegirlo acá o al pagar un envío."
      accion={{ texto: "Actualizar", accion: cargar, disabled: cargando }} />;
    return (
      <>
        <View style={[s.fila, { borderWidth: 2, borderRadius: RADIOS.tarjeta, paddingHorizontal: 12,
          backgroundColor: tema.colores.superficie, borderColor: foco ? tema.colores.acento : tema.colores.borde }]}>
          <Icono nombre="search" color={tema.colores.secundario} />
          <TextInput value={busqueda} onChangeText={setBusqueda} onFocus={() => setFoco(true)} onBlur={() => setFoco(false)}
            placeholder="Código, motivo o porcentaje" accessibilityLabel="Buscar cupones"
            placeholderTextColor={tema.colores.secundario} returnKeyType="search" autoCorrect={false}
            style={[s.cuerpo, { color: tema.colores.texto, flex: 1, minWidth: 0, minHeight: 50 }]} />
          {!!busqueda && <Accion texto="Borrar" accion={() => setBusqueda("")} />}
        </View>
        <View style={s.fila}>
          {(Object.keys(filtros) as Filtro[]).map(f => <Accion key={f} texto={filtros[f]}
            seleccionado={filtro === f} accion={() => setFiltro(f)} />)}
        </View>
        <View style={[s.fila, { justifyContent: "space-between" }]}>
          <Text accessibilityLiveRegion="polite" style={tema.estilo(s.titulo)}>
            {visibles.length === 1 ? "1 cupón" : visibles.length + " cupones"}
          </Text>
          <Accion texto={cargando ? "Actualizando…" : "Actualizar"} accion={cargar} disabled={cargando} />
        </View>
        <View testID="grilla-cupones" onLayout={e => setDoble(e.nativeEvent.layout.width >= 740)}>
          <Transicion cambio={filtro} style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 20 }}>
            {visibles.map(c => <TarjetaCupon key={c.codigo} cupon={c} doble={doble}
              usar={() => usar(c)} soporte={() => navigation.navigate("Soporte")} />)}
          </Transicion>
        </View>
        {!visibles.length && <Estado icono="search" titulo="Sin coincidencias"
          detalle="Probá con otro código o cambiá los filtros."
          accion={{ texto: "Ver todos los cupones", accion: () => { setBusqueda(""); setFiltro("todos"); } }} />}
      </>
    );
  }
  return (
    <ScrollView style={{ flex: 1, backgroundColor: tema.colores.fondo }} contentContainerStyle={s.contenido}
      keyboardShouldPersistTaps="handled" keyboardDismissMode={CIERRE_TECLADO} automaticallyAdjustKeyboardInsets>
      {contenido()}
    </ScrollView>
  );
}
