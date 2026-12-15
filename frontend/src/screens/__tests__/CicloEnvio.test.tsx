import React from "react";
import { Dimensions } from "react-native";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import DetalleEnvioScreen from "../DetalleEnvioScreen";
import SeguimientoScreen from "../SeguimientoScreen";
import PagoScreen from "../PagoScreen";
import { obtenerEnvio } from "../../services/enviosService";

let mockTema = "oscuro";
const mockMapa = jest.fn<null, [unknown]>(() => null);
jest.mock("../../components/MapaSeguimiento", () => (props: unknown) => mockMapa(props));
jest.mock("../../hooks/usePreferencias", () => ({ usePreferencias: () => ({ tema: mockTema }) }));
jest.mock("../../hooks/useMovimientoReducido", () => ({ useMovimientoReducido: () => true }));
jest.mock("../../services/enviosService", () => ({ obtenerEnvio: jest.fn() }));
jest.mock("../../services/cuponesService", () => ({ listarCupones: async () => [] }));
jest.mock("../../services/authService", () => ({ obtenerUsuarioSesion: () => ({ id: 1 }) }));
jest.mock("../../services/permisos", () => ({ puede: () => false }));
jest.mock("../../services/descargas", () => ({}));
jest.mock("../../services/pagosService", () => ({}));
jest.mock("../../services/realtimeEnvios", () => ({ escucharEnvio: async () => null }));
jest.mock("../../services/seguimientoService", () => ({
  geocodificarDireccion: async (direccion: string) => ({ direccion, latitude: 1, longitude: 2 }),
}));

const envio = { id: 1, clienteId: 1, codigo: "ENV-TEST", estado: "pendiente", estadoPago: "pendiente",
  origen: "Retiro de prueba", destino: "Entrega de prueba", precio: 1200.75 };
const datos = { envio, eventos: [], pagos: [] };
const navigation = { navigate: jest.fn(), addListener: jest.fn() };
const route = { params: { codigo: envio.codigo, envioCodigo: envio.codigo } };
const consultar = obtenerEnvio as jest.Mock;

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test.each([360, 390, 768, 844, 1024, 1440, 1920])("del detalle al pago y seguimiento en %i px", async width => {
  const horizontal = width === 844;
  mockTema = [390, 844, 1440].includes(width) ? "claro" : "oscuro";
  jest.spyOn(Dimensions, "get").mockReturnValue({ width, height: horizontal ? 390 : 800, scale: 1, fontScale: 1 });
  consultar.mockResolvedValue(datos);
  const detalle = await render(<DetalleEnvioScreen navigation={navigation} route={route} />);
  await fireEvent.press(await screen.findByText("Continuar al pago"));
  expect(screen.queryByText("Buscando chofer")).toBeNull();
  expect(navigation.navigate).toHaveBeenCalledWith("Pago", expect.objectContaining({ envioCodigo: envio.codigo }));
  await detalle.unmount();

  const pago = await render(<PagoScreen navigation={navigation} route={route} />);
  expect(await screen.findByText("Mercado Pago")).toBeOnTheScreen();
  expect(screen.getByText(envio.origen)).toBeOnTheScreen();
  expect(screen.getByText(envio.destino)).toBeOnTheScreen();
  await pago.unmount();

  consultar.mockResolvedValue({ ...datos, envio: { ...envio, estadoPago: "pagado", estado: "en_viaje" } });
  await render(<SeguimientoScreen navigation={navigation} route={route} />);
  expect(await screen.findByText("Esperando la ubicación del chofer…")).toBeOnTheScreen();
  await waitFor(() => expect(mockMapa).toHaveBeenCalledWith(expect.objectContaining({ ubicacionChofer: null })));
  await fireEvent.press(screen.getByText("Ver detalle del envío"));
  expect(navigation.navigate).toHaveBeenCalledWith("DetalleEnvio", { codigo: envio.codigo });
});

test("la entrega habilita la valoración, la foto y el comprobante para el cliente", async () => {
  consultar.mockResolvedValue({ ...datos, envio: { ...envio, estado: "entregado", estadoPago: "pagado", choferId: 2 },
    pagos: [{ codigo: "P-TEST", monto: 1200.75, estado: "aprobado", metodo: "tarjeta", modoProc: "sandbox" }],
    entrega: { conFoto: true, fotoUrl: "https://example.invalid/foto" } });
  await render(<DetalleEnvioScreen navigation={navigation} route={route} />);
  expect(await screen.findByText("¿Cómo fue la entrega?")).toBeOnTheScreen();
  expect(screen.getByLabelText("Foto de comprobante de la entrega")).toBeOnTheScreen();
  expect(screen.getByText("Descargar comprobante de pago (PDF)")).toBeOnTheScreen();
  expect(screen.queryByText("Continuar al pago")).toBeNull();
});

test("una consulta lenta de seguimiento no se descarta al vencer el intervalo", async () => {
  jest.useFakeTimers();
  try {
    let responder!: (valor: typeof datos) => void;
    consultar.mockReturnValueOnce(new Promise<typeof datos>(resolver => { responder = resolver; }));
    const vista = await render(<SeguimientoScreen navigation={navigation} route={route} />);
    await act(async () => { jest.advanceTimersByTime(20000); });
    expect(consultar).toHaveBeenCalledTimes(1);
    await act(async () => {
      responder({ ...datos, envio: { ...envio, estado: "en_viaje", estadoPago: "pagado" } });
    });
    expect(screen.getByText("Esperando la ubicación del chofer…")).toBeOnTheScreen();
    await vista.unmount();
    await act(async () => { jest.advanceTimersByTime(20000); });
    expect(consultar).toHaveBeenCalledTimes(1);
  } finally {
    jest.useRealTimers();
  }
});
