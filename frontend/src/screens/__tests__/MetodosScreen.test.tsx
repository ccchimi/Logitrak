import React from "react";
import { Dimensions } from "react-native";
import { auditarAmpliacion, auditarContraste } from "../../__pruebas__/contraste";
import { DISENO } from "../../theme/diseno";
import { CLARO } from "../../theme/paleta";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import MetodosScreen, { type NavegacionPagos } from "../MetodosScreen";
import { listarPaginaEnvios, obtenerEnvio } from "../../services/enviosService";

let mockTema = "oscuro";
jest.mock("../../hooks/usePreferencias", () => ({ usePreferencias: () => ({ tema: mockTema }) }));
jest.mock("@react-navigation/native", () => ({
  useFocusEffect: (effect: () => void) => require("react").useEffect(effect, [effect]),
}));
jest.mock("../../services/enviosService", () => ({
  listarPaginaEnvios: jest.fn(),
  obtenerEnvio: jest.fn(),
}));

const listar = listarPaginaEnvios as jest.Mock;
const detalle = obtenerEnvio as jest.Mock;
const navigate = jest.fn();
const navigation = { navigate } as unknown as NavegacionPagos;
const envio = {
  codigo: "PRUEBA", estado: "pendiente", estadoPago: "pendiente",
  precio: 500, moneda: "ARS", origen: "Origen", destino: "Destino",
  creadoEn: "2026-01-01T00:00:00Z",
};
const pagina = (envios: unknown[], siguiente: string | null = null) =>
  ({ exito: true, pagina: { envios, siguiente } });

beforeEach(() => {
  jest.clearAllMocks();
  listar.mockResolvedValue(pagina([envio]));
});

test("explica la simulación sin solicitar datos y permite iniciar un envío", async () => {
  listar.mockResolvedValue(pagina([]));
  await render(<MetodosScreen navigation={navigation} />);
  expect(screen.queryAllByRole("textbox")).toHaveLength(0);
  expect(screen.getByText(/Solo para pruebas/)).toBeOnTheScreen();
  expect(screen.getByText(/no permite guardar tarjetas/)).toBeOnTheScreen();
  await fireEvent.press(await screen.findByText("Solicitar un envío"));
  expect(navigate).toHaveBeenCalledWith("SolicitudEnvio");
});

test("solo abre el checkout tras consultar el importe vigente y conserva el seguimiento", async () => {
  detalle.mockResolvedValue({ envio: { ...envio, precio: 450 } });
  await render(<MetodosScreen navigation={navigation} />);
  await fireEvent.press(await screen.findByText(/Pagar \$/));
  expect(detalle).toHaveBeenCalledWith(envio.codigo);
  await waitFor(() => expect(navigate).toHaveBeenCalledWith("Pago", expect.objectContaining({
    envioCodigo: envio.codigo, monto: 450, moneda: "ARS",
    seguimiento: expect.objectContaining({ origen: envio.origen, referencia: envio.codigo }),
  })));
});

test("no repite la consulta ni abre el checkout si el envío se pagó mientras tanto", async () => {
  let resolver!: (valor: unknown) => void;
  detalle.mockReturnValue(new Promise(resolve => { resolver = resolve; }));
  await render(<MetodosScreen navigation={navigation} />);
  await fireEvent.press(await screen.findByText(/Pagar \$/));
  await fireEvent.press(screen.getByText("Verificando…"));
  expect(detalle).toHaveBeenCalledTimes(1);
  resolver({ envio: { ...envio, estadoPago: "pagado" } });
  expect(await screen.findByText("Pagado")).toBeOnTheScreen();
  expect(navigate).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText("Ver detalle"));
  expect(navigate).toHaveBeenCalledWith("DetalleEnvio", { codigo: envio.codigo });
});

test("excluye vencidos, cancelados y devueltos del pago, permite reintentar rechazados", async () => {
  listar.mockResolvedValue(pagina([
    { ...envio, codigo: "A", pagoVenceEn: "2020-01-01T00:00:00Z" },
    { ...envio, codigo: "B", estado: "cancelado" },
    { ...envio, codigo: "C", estadoPago: "reembolsado" },
    { ...envio, codigo: "D", estadoPago: "rechazado" },
  ]));
  await render(<MetodosScreen navigation={navigation} />);
  expect(await screen.findByText("Plazo vencido")).toBeOnTheScreen();
  expect(screen.getByText("Envío cancelado")).toBeOnTheScreen();
  expect(screen.getByText("Importe devuelto")).toBeOnTheScreen();
  expect(screen.getAllByText(/Pagar \$/)).toHaveLength(1);
});

test("conserva la primera página ante un error y reintenta desde el cursor", async () => {
  listar.mockResolvedValueOnce(pagina([{ ...envio, codigo: "Antes", estadoPago: "pagado" }], "cursor"))
    .mockResolvedValueOnce({ exito: false });
  await render(<MetodosScreen navigation={navigation} />);
  await fireEvent.press(await screen.findByText("Cargar más envíos"));
  expect(screen.queryByText(/No tenés envíos/)).toBeNull();
  await fireEvent.press(await screen.findByText("Reintentar"));
  expect(await screen.findByText(envio.codigo)).toBeOnTheScreen();
  expect(screen.getByText("Antes")).toBeOnTheScreen();
  expect(listar).toHaveBeenLastCalledWith(expect.objectContaining({ cursor: "cursor" }));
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
    listar.mockResolvedValue(pagina([envio, { ...envio, codigo: "Pagado1", estadoPago: "pagado" }]));
    await render(<MetodosScreen navigation={navigation} />);
    expect(await screen.findByText("Pagado")).toBeOnTheScreen();
    expect(auditarContraste(screen.root as never, tema === "claro" ? CLARO.fondo : DISENO.fondo)).toEqual([]);
    expect(auditarAmpliacion(screen.root as never)).toEqual([]);
  });
});

test("si falla la verificación, permite reintentar sin iniciar el pago", async () => {
  detalle.mockResolvedValueOnce(null);
  await render(<MetodosScreen navigation={navigation} />);
  await fireEvent.press(await screen.findByText(/Pagar \$/));
  expect(await screen.findByText(/No pudimos verificar/)).toBeOnTheScreen();
  expect(navigate).not.toHaveBeenCalled();
  expect(screen.getByText(/Pagar \$/)).toBeEnabled();
});
