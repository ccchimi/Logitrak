import React from "react";
import { Dimensions } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { auditarContraste, auditarAmpliacion } from "../../__pruebas__/contraste";
import { CLARO } from "../../theme/paleta";
import { DISENO } from "../../theme/diseno";

let mockTema = "oscuro";
let mockRol = "cliente";
jest.mock("../../hooks/usePreferencias", () => ({ usePreferencias: () => ({ tema: mockTema }) }));
jest.mock("../../hooks/useMovimientoReducido", () => ({ useMovimientoReducido: () => true }));
jest.mock("../../components/MapaSeguimiento", () => () => null);
jest.mock("../../components/EscanerIdentidad", () => () => null);
jest.mock("../../hooks/useGpsDelViaje", () => ({ useGpsDelViaje: () => ({}) }));
jest.mock("../../services/pushService", () => ({}));
jest.mock("../../services/api", () => ({
  llamarApi: async () => ({ exito: false, error: "Sin conexión", sinConexion: true }),
  obtenerUsuarioSesion: () => ({ id: 1, usuario: "prueba", nombreCompleto: "Persona de prueba", rol: mockRol }),
  escucharUsuarioSesion: () => () => undefined,
}));
jest.mock("@react-navigation/native", () => ({
  useIsFocused: () => true,
  useFocusEffect: (effect: () => void) => require("react").useEffect(effect, [effect]),
}));
jest.mock("react-native-safe-area-context", () => ({
  SafeAreaView: require("react-native").View,
  useSafeAreaInsets: () => ({ top: 24, bottom: 20, left: 0, right: 0 }),
}));

const navigation = { navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true,
  isFocused: () => true, addListener: () => () => undefined };
const route = { params: { codigo: "TEST", envioCodigo: "TEST", documento: "terminos" } };
const pantallas = [
  "AdminDashboardScreen",
  "ArrepentimientoScreen",
  "ChatEnvioScreen",
  "ChoferScreen",
  "CuentaCobroScreen",
  "CuponeraScreen",
  "DetalleEnvioScreen",
  "DocumentoLegalScreen",
  "EscaneoEnTelefonoScreen",
  "EstadisticasScreen",
  "HistorialScreen",
  "HomeScreen",
  "Inicio",
  "LoginScreens",
  "MetodosScreen",
  "NotificacionesScreen",
  "PagoScreen",
  "PerfilScreen",
  "RecuperarScreen",
  "RegistroScreen",
  "SeguimientoScreen",
  "SolicitudEnvioScreen",
  "SoporteScreen",
  "TodosPedidosScreen",
  "TrabajaConNosotrosScreen",
  "UsuariosAdminScreen",
];

afterEach(() => jest.restoreAllMocks());

function rolDePantalla(nombre: string) {
  if (/Admin|TodosPedidos/.test(nombre)) return "admin";
  if (/Chofer|Estadisticas|CuentaCobro/.test(nombre)) return "chofer";
  return "cliente";
}

function dimensiones(width: number) {
  const horizontal = width === 844;
  let fontScale = 1;
  if (width === 360) fontScale = 2;
  if (horizontal) fontScale = 1.5;
  return { width, height: horizontal ? 390 : 800, fontScale, scale: 1 };
}

test.each(pantallas)("%s se monta sin conexión al cambiar de tamaño y tema", async nombre => {
  mockRol = rolDePantalla(nombre);
  const Pantalla = require("../" + nombre).default;
  const medidas = jest.spyOn(Dimensions, "get");
  for (const tema of ["oscuro", "claro"]) {
    mockTema = tema;
    for (const width of [360, 390, 768, 844, 1024, 1440, 1920]) {
      medidas.mockReturnValue(dimensiones(width));
      const vista = await render(<Pantalla navigation={navigation} route={route} codigo="TEST"
        onGoLogin={jest.fn()} alVolver={jest.fn()} />);
      expect(screen.toJSON()).not.toBeNull();
      {
        const fallas = auditarContraste(screen.root as never, tema === "claro" ? CLARO.fondo : DISENO.fondo);
        const cortes = auditarAmpliacion(screen.root as never);
        expect({ tema, width, fallas, cortes }).toEqual({ tema, width, fallas: [], cortes: [] });
      }
      await vista.unmount();
    }
  }
});

test.each(["claro", "oscuro"])("ofertas, actividad y entrega con texto ampliado en modo %s", async tema => {
  mockTema = tema;
  jest.spyOn(Dimensions, "get").mockReturnValue({ width: 360, height: 800, fontScale: 2, scale: 1 });
  const Ofertas = require("../../components/chofer/OfertasDisponibles").default;
  const Actividad = require("../../components/chofer/ActividadReciente").default;
  const Viaje = require("../../components/chofer/ViajeEnCurso").default;
  const ofertas = ["alta", "media", "baja"].map((prioridad, i) => ({
    envioCodigo: "PRUEBA-" + i, origen: "Punto de retiro", destino: "Domicilio de entrega",
    prioridad, tarifa: 12000, pagoChofer: 8000, slaMin: 60, distanciaKm: 10, pesoKg: 2, bultos: 1,
  }));
  const viaje = { ...ofertas[0], id: 1, estado: "completada" };
  await render(<>
    <Ofertas ofertas={ofertas} tomando={null} buscando={false} onTomar={jest.fn()}
      onVerDetalle={jest.fn()} onActualizar={jest.fn()} aviso={null} error={null} />
    <Actividad viajes={[viaje]} cargando={false} />
    <Viaje viaje={{ ...viaje, estado: "aceptada" }} paso={2} gps={{ ubicacion: { estado: "sin_permiso" } }}
      onAvanzar={jest.fn()} onVerDetalle={jest.fn()} onAbrirChat={jest.fn()} />
  </>);
  expect(screen.getByRole("button", { name: "Confirmar entrega" })).toBeOnTheScreen();
  expect(auditarContraste(screen.root as never, tema === "claro" ? CLARO.fondo : DISENO.fondo)).toEqual([]);
  expect(auditarAmpliacion(screen.root as never)).toEqual([]);
});
