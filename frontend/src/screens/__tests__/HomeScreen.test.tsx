import React from "react";
import { Dimensions } from "react-native";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { auditarAmpliacion, auditarContraste } from "../../__pruebas__/contraste";
import { DISENO } from "../../theme/diseno";
import { CLARO } from "../../theme/paleta";
import { listarPaginaEnvios, obtenerEnvio, type Envio } from "../../services/enviosService";
import { estadoVisible } from "../../services/viajesService";
import HomeScreen from "../HomeScreen";

let mockTema = "oscuro";
jest.mock("../../hooks/usePreferencias", () => ({ usePreferencias: () => ({ tema: mockTema }) }));
jest.mock("../../hooks/useMovimientoReducido", () => ({ useMovimientoReducido: () => true }));
jest.mock("../../services/permisos", () => ({ puede: () => false }));
jest.mock("../../services/authService", () => ({
  obtenerUsuarioSesion: () => ({ id: 1, nombreCompleto: "Cliente Prueba" }),
}));
jest.mock("@react-navigation/native", () => ({
  useIsFocused: () => true,
  useFocusEffect: (effect: () => void) => require("react").useEffect(effect, [effect]),
}));
jest.mock("../../services/enviosService", () => ({
  listarPaginaEnvios: jest.fn(), obtenerEnvio: jest.fn(),
}));

const listar = listarPaginaEnvios as jest.Mock;
const detalle = obtenerEnvio as jest.Mock;
const navigate = jest.fn();
const abrir = () => render(<HomeScreen navigation={{ navigate }} />);
const envio = {
  codigo: "PRUEBA", clienteId: 1, estado: "pendiente", estadoPago: "pagado",
  precio: 500, moneda: "ARS", origen: "Origen", destino: "Destino",
};
const impago = { ...envio, codigo: "PAGO", estadoPago: "pendiente" };
const pagina = (envios: unknown[], siguiente: string | null = null) =>
  ({ exito: true, pagina: { envios, siguiente } });

beforeEach(() => {
  jest.resetAllMocks();
  listar.mockResolvedValue(pagina([envio]));
  detalle.mockResolvedValue({ envio: impago, pagos: [] });
});

test.each([
  ["pendiente", "pagado", "Buscando chofer"], ["pendiente", "pendiente", "Pendiente de pago"],
  ["pendiente", "rechazado", "Pago rechazado"], ["asignado", "pagado", "Chofer asignado"],
  ["en_viaje", "pagado", "En viaje"], ["entregado", "pagado", "Entregado"],
  ["cancelado", "pendiente", "Cancelado"], ["cancelado", "reembolsado", "Reembolsado"],
  ["otro", "pagado", "Estado no disponible"], ["pendiente", "otro", "Estado no disponible"],
])("%s con pago %s", (estado, estadoPago, esperado) => {
  expect(estadoVisible({ estado, estadoPago } as Envio)).toBe(esperado);
});

test("busca chofer aunque la primera página solo incluya impagos", async () => {
  listar.mockResolvedValueOnce(pagina([]));
  await abrir();
  expect(await screen.findByText("Tus envíos empiezan acá")).toBeOnTheScreen();
  listar.mockResolvedValueOnce(pagina([impago], "cursor"));
  await fireEvent.press(screen.getByText("Buscando chofer"));
  expect(await screen.findByText("PRUEBA")).toBeOnTheScreen();
  expect(listar).toHaveBeenLastCalledWith(expect.objectContaining({ estado: "pendiente", cursor: "cursor" }));
  await fireEvent.press(screen.getByText("Seguimiento"));
  expect(navigate).toHaveBeenCalledWith("Seguimiento", expect.objectContaining({ envioCodigo: envio.codigo }));
});

test("conserva los envíos al fallar otra página y reintenta sin duplicarlos", async () => {
  listar.mockResolvedValueOnce(pagina([envio], "opaco"))
    .mockResolvedValueOnce({ exito: false, sinConexion: true })
    .mockResolvedValueOnce(pagina([envio, impago]));
  await abrir();
  await fireEvent.press(await screen.findByText("Cargar más envíos"));
  expect(await screen.findByText(/Sin conexión/)).toBeOnTheScreen();
  expect(screen.getByText("PRUEBA")).toBeOnTheScreen();
  await fireEvent.press(screen.getByText("Reintentar"));
  expect(await screen.findByText("PAGO")).toBeOnTheScreen();
  expect(screen.getAllByText("PRUEBA")).toHaveLength(1);
  expect(listar).toHaveBeenLastCalledWith(expect.objectContaining({ cursor: "opaco" }));
});

test("distingue error de servidor, búsqueda vacía y coincidencia por chofer", async () => {
  listar.mockResolvedValueOnce({ exito: false }).mockResolvedValue(pagina([{ ...envio, choferNombre: "Martín" }]));
  await abrir();
  expect(await screen.findByText(/El servidor/)).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText("Buscar"), "nadie");
  expect(await screen.findByText("No encontramos envíos")).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText("Buscar"), " martin ");
  expect(await screen.findByText("PRUEBA")).toBeOnTheScreen();
});

test("verifica el importe de un QR pendiente y evita la doble navegación", async () => {
  listar.mockResolvedValue(pagina([impago]));
  detalle.mockResolvedValueOnce({ envio: impago, pagos: [{ estado: "pendiente", modoProc: "real" }] });
  await abrir();
  const boton = await screen.findByText("Retomar pago");
  let resolver!: (valor: unknown) => void;
  detalle.mockReturnValueOnce(new Promise(resolve => { resolver = resolve; }));
  await fireEvent.press(boton);
  await fireEvent.press(screen.getByText("Verificando…"));
  resolver({ envio: { ...impago, precio: 450 }, pagos: [] });
  await waitFor(() => expect(navigate).toHaveBeenCalledWith("Pago", expect.objectContaining({ monto: 450 })));
  expect(navigate).toHaveBeenCalledTimes(1);
  expect(detalle).toHaveBeenCalledTimes(2);
});

test.each([
  { envio: { ...impago, pagoVenceEn: "2020-01-01T00:00:00Z" }, pagos: [] },
  { envio: impago, pagos: [{ estado: "pendiente", modoProc: "real", pagoExtId: "externo" }] },
  { envio: { ...impago, estadoPago: "pagado" }, pagos: [] },
])("bloquea el pago si el detalle cambia", async actual => {
  listar.mockResolvedValue(pagina([impago]));
  await abrir();
  const boton = await screen.findByText("Retomar pago");
  detalle.mockResolvedValue(actual);
  await fireEvent.press(boton);
  expect(await screen.findByText(/ya no está disponible/)).toBeOnTheScreen();
  expect(screen.queryByText("Retomar pago")).toBeNull();
  expect(navigate).not.toHaveBeenCalled();
});

describe.each(["oscuro", "claro"])("Tema %s", tema => {
  afterEach(() => {
    jest.restoreAllMocks();
    mockTema = "oscuro";
  });
  test.each([360, 390, 768, 844, 1024, 1440, 1920])("contraste y ampliación a %i px", async width => {
    mockTema = tema;
    jest.spyOn(Dimensions, "get").mockReturnValue({
      width, height: width === 844 ? 390 : 800, scale: 1, fontScale: 1,
    });
    listar.mockResolvedValue(pagina([envio, impago]));
    await abrir();
    expect(await screen.findByText("Retomar pago")).toBeOnTheScreen();
    expect(auditarContraste(screen.root as never, tema === "claro" ? CLARO.fondo : DISENO.fondo)).toEqual([]);
    expect(auditarAmpliacion(screen.root as never)).toEqual([]);
  });
});

test("ordena por antigüedad considerando también las páginas siguientes", async () => {
  await abrir();
  await screen.findByText("PRUEBA");
  listar.mockResolvedValueOnce(pagina([envio], "siguiente"))
    .mockResolvedValueOnce(pagina([{ ...envio, codigo: "ANTERIOR" }]));
  await fireEvent.press(screen.getByText(/Más recientes/));
  await screen.findByText("ANTERIOR");
  expect(screen.getAllByText(/^(ANTERIOR|PRUEBA)$/).map(t => t.props.children)).toEqual(["ANTERIOR", "PRUEBA"]);
});

test("un pago real con referencia externa queda en procesamiento sin ofrecer un segundo cobro", async () => {
  listar.mockResolvedValue(pagina([impago]));
  detalle.mockResolvedValue({ envio: impago, pagos: [
    { estado: "pendiente", modoProc: "real", pagoExtId: "externo" },
  ] });
  await abrir();
  await screen.findByText("PAGO");
  expect(screen.getAllByText("Pago en procesamiento")).toHaveLength(2);
  expect(screen.queryByText("Retomar pago")).toBeNull();
});

test("un envío vencido conserva el estado del servidor y no ofrece retomar el pago", async () => {
  const vencido = { ...impago, pagoVenceEn: "2020-02-01T15:00:00Z" };
  listar.mockResolvedValue(pagina([vencido]));
  detalle.mockResolvedValue({ envio: vencido, pagos: [] });
  await abrir();
  expect(await screen.findByText(/Plazo de pago.*2020/)).toBeOnTheScreen();
  expect(screen.getAllByText("Pendiente de pago")).toHaveLength(2);
  expect(screen.queryByText("Retomar pago")).toBeNull();
});
