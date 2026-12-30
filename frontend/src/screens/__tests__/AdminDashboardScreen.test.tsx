import React from "react";
import { Dimensions } from "react-native";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { auditarAmpliacion, auditarContraste } from "../../__pruebas__/contraste";
import { DISENO } from "../../theme/diseno";
import { CLARO } from "../../theme/paleta";
import { obtenerPanel, consultarPedidos } from "../../services/panelAdminService";
import { anularLiquidacion, liquidacionesPorPagar, marcarLiquidacionPagada } from "../../services/cobrosService";
import { listarDevolucionesPendientes } from "../../services/pagosService";
import { periodoArgentina } from "../../helpers/panelAdmin";
import { obtenerTarifas, publicarTarifas } from "../../services/tarifasService";
import AdminDashboardScreen from "../AdminDashboardScreen";
import UsuariosAdminScreen from "../UsuariosAdminScreen";
import { obtenerUsuariosAdmin, generarContrasenaTemporal } from "../../services/usuariosAdminService";
import TodosPedidosScreen from "../TodosPedidosScreen";

let mockTema = "oscuro";
jest.mock("../../services/tarifasService", () => ({
  ...jest.requireActual("../../services/tarifasService"), obtenerTarifas: jest.fn(), publicarTarifas: jest.fn(),
}));
let mockFinanzas = false;
jest.mock("../../hooks/usePreferencias", () => ({ usePreferencias: () => ({ tema: mockTema }) }));
jest.mock("../../hooks/useMovimientoReducido", () => ({ useMovimientoReducido: () => true }));
jest.mock("../../services/api", () => ({ obtenerUsuarioSesion: () => ({
  rol: mockFinanzas ? "admin" : "soporte", nombreCompleto: "Equipo",
  permisos: mockFinanzas ? undefined : ["envios.ver_todos", "soporte.atender", "usuarios.listar", "usuarios.restablecer_contrasena"],
}) }));
jest.mock("../../services/panelAdminService", () => ({ obtenerPanel: jest.fn(), consultarPedidos: jest.fn() }));
jest.mock("../../services/cobrosService", () => ({ liquidacionesPorPagar: jest.fn(), marcarLiquidacionPagada: jest.fn(), anularLiquidacion: jest.fn() }));
jest.mock("../../services/legalService", () => ({ listarArrepentimientos: async () => [] }));
jest.mock("../../services/pagosService", () => ({ listarDevolucionesPendientes: jest.fn() }));

jest.mock("@react-navigation/native", () => ({
  useFocusEffect: (effect: () => void) => require("react").useEffect(effect, [effect]),
}));
jest.mock("../../services/authService", () => ({ obtenerUsuarioSesion: () => ({ id: 1 }) }));
jest.mock("../../services/dobleFactorService", () => ({}));
jest.mock("../../services/vehiculosService", () => ({}));
jest.mock("../../services/usuariosAdminService", () => ({
  ...jest.requireActual("../../services/usuariosAdminService"),
  obtenerUsuariosAdmin: jest.fn(), generarContrasenaTemporal: jest.fn(),
}));

const navigation = { navigate: jest.fn(), addListener: () => () => undefined };
const pedidos = consultarPedidos as jest.Mock;
const pagos = liquidacionesPorPagar as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  mockTema = "oscuro";
  mockFinanzas = false;
  (obtenerPanel as jest.Mock).mockImplementation(async (dias) => ({
    generadoEn: "2026-12-01T12:00:00Z", dias,
    ultimas24: { actual: 8, anterior: 4, cambio: 4, porcentaje: 100 },
    totales: { activos: 3, pendientes: 4, cancelados: 1, entregadosPeriodo: 2 },
    alertas: { sinChofer: 2, slaVencido: 1, ofertasVencidas: 1 },
    serie: [{ fecha: "2026-12-01", creados: 8, entregados: 2 }],
    distribucion: { pendiente: 4 }, opciones: { clientes: [], choferes: [] },
  }));
  pedidos.mockResolvedValue({ pedidos: [], pagina: 1, paginas: 1, total: 0 });
  (listarDevolucionesPendientes as jest.Mock).mockResolvedValue([]);
  pagos.mockResolvedValue({ proveedor: "manual", liquidaciones: [] });
});
afterEach(() => { jest.restoreAllMocks(); });

test("soporte ve la actividad aun cuando falla la consulta de recientes", async () => {
  pedidos.mockRejectedValueOnce(new Error());
  await render(<AdminDashboardScreen navigation={navigation} />);
  await screen.findByText(/Reintentar carga de pedidos recientes/);
  expect(screen.queryByText("Gestión financiera")).toBeNull();
  expect(screen.queryByText("Simular rentabilidad")).toBeNull();
  expect(screen.queryByText("Tarifas y comisiones")).toBeNull();
  expect(screen.getByText("Todos los usuarios")).toBeOnTheScreen();
  expect(pagos).not.toHaveBeenCalled();
  expect(listarDevolucionesPendientes).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText("SLA vencido"));
  expect(navigation.navigate).toHaveBeenCalledWith("TodosPedidos", { estado: "activos", atencion: "revision" });
  await fireEvent.press(screen.getByText("Sin chofer"));
  expect(navigation.navigate).toHaveBeenCalledWith("TodosPedidos", {
    estado: "pendiente", atencion: "revision", chofer: "sin_asignar",
  });
  await fireEvent.press(screen.getByText("30 días"));
  await screen.findByText("Entregados · 30 días");
});

test("las tarifas se revisan antes de publicar y se registra la versión", async () => {
  mockFinanzas = true;
  const minimos = { moto: 0, utilitario: 0, furgon: 0, camion: 0 };
  const actual = { version: 0, porcentajeChofer: 78, minimos };
  const cambio = { ...actual, porcentajeChofer: 79.5, motivo: "Ajuste del piloto" };
  (obtenerTarifas as jest.Mock).mockResolvedValue({ exito: true, actual, historial: [] });
  (publicarTarifas as jest.Mock).mockResolvedValue({ exito: true,
    actual: { ...cambio, version: 1, autor: 3, creadoEn: "2026-12-30T12:00:00Z" } });
  await render(<AdminDashboardScreen navigation={navigation} />);
  await fireEvent.press(await screen.findByText("Tarifas y comisiones"));
  await fireEvent.changeText(await screen.findByLabelText("Pago al chofer (%)"), "79,5");
  await fireEvent.changeText(screen.getByLabelText("Motivo del cambio"), cambio.motivo);
  await fireEvent.press(screen.getByText("Revisar cambios"));
  expect(publicarTarifas).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText("Publicar tarifas"));
  expect(publicarTarifas).toHaveBeenCalledWith(cambio);
  expect(await screen.findByText(/Versión vigente 1/)).toBeOnTheScreen();
  expect(screen.getByText(/Admin 3/)).toBeOnTheScreen();
});

test("finanzas prueba un escenario y restaura el ejemplo sin transferir", async () => {
  mockFinanzas = true;
  await render(<AdminDashboardScreen navigation={navigation} />);
  await fireEvent.press(await screen.findByText("Simular rentabilidad"));
  expect(screen.getByText(/278 viajes/)).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText("Porcentaje del chofer (%)"), "100");
  expect(screen.getByText(/Sin margen positivo/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByText("Restaurar ejemplo"));
  expect(screen.getByText(/278 viajes/)).toBeOnTheScreen();
  expect(marcarLiquidacionPagada).not.toHaveBeenCalled();
});

test("la primera consulta respeta la alerta y permite limpiar los filtros", async () => {
  const params = { estado: "pendiente", atencion: "revision", chofer: "sin_asignar" };
  await render(<TodosPedidosScreen navigation={navigation} route={{ params }} />);
  await screen.findByText("Sin coincidencias");
  expect(pedidos).toHaveBeenCalledTimes(1);
  expect(pedidos).toHaveBeenCalledWith(expect.objectContaining({ chofer: "sin_asignar", estado: "pendiente" }),
    expect.objectContaining({ atencion: "revision" }));
  await fireEvent.press(screen.getAllByText("Restablecer filtros")[0]);
  await screen.findByText("Todavía no hay pedidos");
  await fireEvent.changeText(screen.getByLabelText("Buscar pedidos"), "Rosario");
  await waitFor(() => expect(pedidos).toHaveBeenLastCalledWith(expect.objectContaining({ busqueda: "Rosario" }),
    expect.objectContaining({ atencion: "todos", pagina: 1 })));
});

test("las cuentas solo se revelan a pedido y el registro actualiza el contador", async () => {
  mockFinanzas = true;
  pagos.mockResolvedValue({ proveedor: "manual", liquidaciones: [{
    codigo: "PRUEBA", choferNombre: "Prueba", disponible: true, monto: 100,
    cuentaCobro: { tipo: "CBU", cbuCvu: "0000000000000000000123", titular: "Prueba", cuit: "00000000000" },
  }] });
  (marcarLiquidacionPagada as jest.Mock).mockResolvedValue({ exito: true });
  await render(<AdminDashboardScreen navigation={navigation} />);
  await fireEvent.press(await screen.findByRole("button", { name: /Liquidaciones a choferes. 1 en lista/ }));
  expect(screen.queryByText(/0000000000000000000123/)).toBeNull();
  await fireEvent.press(await screen.findByText(/Ver cuenta/));
  expect(screen.getByText(/0000000000000000000123/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByText("Ya lo transferí"));
  await fireEvent.changeText(screen.getByLabelText(/Número de operación/), "TEST");
  await fireEvent.press(screen.getByText("Registrar pago"));
  await screen.findByText("Pago registrado.");
  expect(marcarLiquidacionPagada).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(/0000000000000000000123/)).toBeNull();
});

test("el admin anula una liquidación con un motivo, aunque el chofer no tenga cuenta", async () => {
  mockFinanzas = true;
  pagos.mockResolvedValue({ proveedor: "manual", liquidaciones: [{
    codigo: "LIQ-2026-000001", choferNombre: "Prueba", disponible: true, monto: 100, estado: "pendiente", cuentaCobro: null,
  }] });
  (anularLiquidacion as jest.Mock).mockResolvedValue({ exito: true });
  await render(<AdminDashboardScreen navigation={navigation} />);
  await fireEvent.press(await screen.findByRole("button", { name: /Liquidaciones a choferes. 1 en lista/ }));
  expect(screen.queryByText("Ya lo transferí")).toBeNull();
  await fireEvent.press(screen.getByText("Anular"));
  await fireEvent.changeText(screen.getByLabelText("Motivo de la anulación"), "Dato de prueba de la tesis");
  await fireEvent.press(screen.getByText("Anular liquidación"));
  await screen.findByText("Liquidación anulada.");
  expect(anularLiquidacion).toHaveBeenCalledWith("LIQ-2026-000001", "Dato de prueba de la tesis");
});

test("el rango usa medianoche argentina al cambiar de año", () => {
  expect(periodoArgentina(7, Date.parse("2026-01-01T02:00:00Z"))).toEqual(["2025-12-25", "2025-12-31"]);
});

describe.each(["oscuro", "claro"])("Tema %s", tema => {
  test.each([360, 390, 768, 844, 1024, 1440, 1920])("contraste y ampliación a %i px", async width => {
    mockTema = tema;
    mockFinanzas = true;
    jest.spyOn(Dimensions, "get").mockReturnValue({ width, height: width === 844 ? 390 : 800, scale: 1, fontScale: 1 });
    await render(<AdminDashboardScreen navigation={navigation} />);
    await screen.findByText("Pedidos recientes");
    await screen.findAllByText("Sin pendientes");
    expect(auditarContraste(screen.root as never, tema === "claro" ? CLARO.fondo : DISENO.fondo)).toEqual([]);
    expect(auditarAmpliacion(screen.root as never)).toEqual([]);
  });
});

test("soporte puede abrir la recuperación sin editar roles ni generar claves al abrir", async () => {
  jest.spyOn(Dimensions, "get").mockReturnValue({ width: 390, height: 800, scale: 1, fontScale: 1 });
  const consultar = obtenerUsuariosAdmin as jest.Mock;
  consultar.mockResolvedValue({
    usuarios: [{ id: 2, nombreCompleto: "Prueba", usuario: "cliente", rol: "cliente", creadoEn: "2026-12-01T12:00:00Z" }],
    resumen: { total: 51, clientes: 51 }, pagina: 1, paginas: 3, total: 51,
  });
  await render(<UsuariosAdminScreen navigation={navigation} />);
  await fireEvent.press(await screen.findByText("Contraseña temporal"));
  expect(screen.getByText("Contraseña temporal para Prueba")).toBeOnTheScreen();
  expect(generarContrasenaTemporal).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText("Cancelar"));
  expect(screen.queryByText("Editar datos")).toBeNull();
  expect(screen.queryByText("Cambiar rol")).toBeNull();
  await fireEvent.press(screen.getByText("Última"));
  await waitFor(() => expect(consultar).toHaveBeenLastCalledWith(expect.anything(), 3, 25));
  await fireEvent.changeText(screen.getByLabelText("Buscar usuarios"), "Prueba");
  await waitFor(() => expect(consultar).toHaveBeenLastCalledWith(expect.objectContaining({ busqueda: "Prueba" }), 1, 25));
});

test("el admin llega a las consultas de soporte desde el panel", async () => {
  mockFinanzas = true;
  await render(<AdminDashboardScreen navigation={navigation} />);
  await fireEvent.press(await screen.findByText("Ver consultas"));
  expect(navigation.navigate).toHaveBeenCalledWith("Soporte");
  expect(screen.getByText("Consultas de soporte")).toBeOnTheScreen();
});
