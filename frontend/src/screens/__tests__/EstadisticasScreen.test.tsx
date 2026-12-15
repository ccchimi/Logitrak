import React from "react";
import { Dimensions } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { auditarAmpliacion, auditarContraste } from "../../__pruebas__/contraste";
import { DISENO } from "../../theme/diseno";
import { CLARO } from "../../theme/paleta";
import EstadisticasScreen from "../EstadisticasScreen";
import { consultarHistorialChofer, obtenerReputacion } from "../../services/asignacionesService";

let mockTema = "oscuro";
jest.mock("../../hooks/usePreferencias", () => ({ usePreferencias: () => ({ tema: mockTema }) }));
jest.mock("../../hooks/useMovimientoReducido", () => ({ useMovimientoReducido: () => true }));
jest.mock("@react-navigation/native", () => ({
  useFocusEffect: (effect: () => void) => require("react").useEffect(effect, [effect]),
}));
jest.mock("../../services/asignacionesService", () => ({
  consultarHistorialChofer: jest.fn(), obtenerReputacion: jest.fn(),
}));

const historial = consultarHistorialChofer as jest.Mock;
const reputacion = obtenerReputacion as jest.Mock;
function viaje(dias: number) {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() - dias);
  return { estado: "completada", generadaEn: fecha.toISOString(), respondidaEn: fecha.toISOString(), pagoChofer: 100 };
}

beforeEach(() => {
  jest.clearAllMocks();
  historial.mockResolvedValue([viaje(0), viaje(10), viaje(50)]);
  reputacion.mockResolvedValue({ cantidad: 3, promedio: 4 });
});
afterEach(() => {
  jest.restoreAllMocks();
  mockTema = "oscuro";
});

test("cambia el rango sin nuevas consultas y permite seleccionar barras", async () => {
  await render(<EstadisticasScreen />);
  expect(await screen.findByText("$100")).toBeOnTheScreen();
  await fireEvent.press(screen.getByText("Últimos 30 días"));
  expect(screen.getByText("$200")).toBeOnTheScreen();
  const barras = screen.getAllByRole("button", { name: /entregas? ·/ });
  expect(barras).toHaveLength(6);
  await fireEvent(barras[0], "hoverIn");
  expect(screen.getByRole("tooltip")).toHaveTextContent(/0 entregas/);
  await fireEvent(barras[0], "hoverOut");
  await fireEvent(barras[0], "focus");
  expect(screen.getByText(/0 entregas ·/)).toBeOnTheScreen();
  await fireEvent(barras[0], "blur");
  await fireEvent.press(barras[0]);
  expect(screen.getByText(/0 entregas ·/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByText("Último año"));
  expect(screen.getByText("$300")).toBeOnTheScreen();
  expect(screen.getByText(/3 calificaciones/)).toBeOnTheScreen();
  expect(historial).toHaveBeenCalledTimes(1);
});

test("distingue una falla de una lista vacía", async () => {
  historial.mockResolvedValueOnce(null).mockResolvedValueOnce([]);
  await render(<EstadisticasScreen />);
  expect(await screen.findByText(/No pudimos cargar el historial/)).toBeOnTheScreen();
  expect(screen.queryByText("$0")).toBeNull();
  await fireEvent.press(screen.getByText("Reintentar"));
  expect(await screen.findByText(/Sin actividad registrada/)).toBeOnTheScreen();
});

test("muestra el límite aunque falle la reputación", async () => {
  historial.mockResolvedValue(Array(100).fill(viaje(90)));
  reputacion.mockRejectedValueOnce(new Error());
  await render(<EstadisticasScreen />);
  await fireEvent.press(await screen.findByText("Último año"));
  expect(await screen.findByText(/Solo se consultaron las 100 asignaciones/)).toBeOnTheScreen();
  expect(screen.getByText(/No pudimos cargar tu valoración/)).toBeOnTheScreen();
});

describe.each(["oscuro", "claro"])("Tema %s", tema => {
  test.each([360, 390, 768, 844, 1024, 1440, 1920])("contraste y ampliación a %i px", async width => {
    mockTema = tema;
    jest.spyOn(Dimensions, "get").mockReturnValue({
      width, height: width === 844 ? 390 : 800, scale: 1, fontScale: 1,
    });
    await render(<EstadisticasScreen />);
    expect(await screen.findByText("Ganancias")).toBeOnTheScreen();
    expect(auditarContraste(screen.root as never, tema === "claro" ? CLARO.fondo : DISENO.fondo)).toEqual([]);
    expect(auditarAmpliacion(screen.root as never)).toEqual([]);
  });
});
