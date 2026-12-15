import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { auditarAmpliacion, auditarContraste } from "../../__pruebas__/contraste";
import { llamarApi } from "../../services/api";
import { iniciarCheckout } from "../../services/pagosService";
import { DISENO } from "../../theme/diseno";
import { CLARO } from "../../theme/paleta";
import CuponeraScreen from "../CuponeraScreen";
import NotificacionesScreen from "../NotificacionesScreen";
import PagoScreen from "../PagoScreen";

let mockTema = "oscuro";
jest.mock("../../hooks/usePreferencias", () => ({ usePreferencias: () => ({ tema: mockTema }) }));
jest.mock("../../hooks/useMovimientoReducido", () => ({ useMovimientoReducido: () => true }));
jest.mock("../../services/api", () => ({ llamarApi: jest.fn() }));
jest.mock("../../services/authService", () => ({ obtenerUsuarioSesion: () => ({ rol: "cliente" }) }));
jest.mock("../../services/pagosService", () => ({ iniciarCheckout: jest.fn() }));
jest.mock("../../services/enviosService", () => ({ obtenerEnvio: async () => ({
  envio: { codigo: "ENV", precio: 1000, estado: "pendiente", estadoPago: "pendiente" }, pagos: [],
}) }));

const api = llamarApi as jest.Mock;
const navigation = { navigate: jest.fn() };
const cupon = { id: 1, codigo: "TEST", motivo: "Compensación", descuentoPct: 20, estado: "activo",
  venceEn: new Date(Date.now() + 86400000).toISOString() };
const aviso = { tipo: "cupon.acreditado", titulo: "Cupón nuevo", cuerpo: "Aviso de prueba",
  id: 1, creadaEn: new Date().toISOString(), datos: { cuponCodigo: "TEST", envioCodigo: "ENV" } };
const route = { params: { envioCodigo: "ENV", cuponCodigo: "TEST", monto: 1000 } };
beforeEach(() => {
  jest.resetAllMocks();
  mockTema = "oscuro";
});

test("distingue la falla de la cuponera vacía y permite reintentar", async () => {
  api.mockResolvedValueOnce({ exito: false }).mockResolvedValue({ exito: true, cupones: [] });
  await render(<CuponeraScreen navigation={navigation} />);
  await fireEvent.press(await screen.findByText("Reintentar"));
  expect(await screen.findByText("Todavía no tenés cupones")).toBeOnTheScreen();
});

test.each(["oscuro", "claro"])("busca sin tildes, filtra y lleva el código a Boxy, tema %s", async tema => {
  mockTema = tema;
  api.mockResolvedValue({ exito: true, cupones: [cupon,
    { ...cupon, codigo: "VIEJO", venceEn: "2020-01-01" }, { ...cupon, codigo: "USADO", estado: "usado" }] });
  await render(<CuponeraScreen navigation={navigation} />);
  await fireEvent.press(await screen.findByText("Vencidos"));
  expect(screen.getByText("VIEJO")).toBeOnTheScreen();
  expect(screen.queryByText("Usar en un envío")).toBeNull();
  await fireEvent.press(screen.getByText("Utilizados"));
  expect(screen.getByText("USADO")).toBeOnTheScreen();
  await fireEvent.press(screen.getByText("Por vencer"));
  await fireEvent.changeText(screen.getByLabelText("Buscar cupones"), "compensacion");
  expect(screen.getByText("Vence mañana")).toBeOnTheScreen();
  expect(auditarContraste(screen.root as never, tema === "claro" ? CLARO.fondo : DISENO.fondo)).toEqual([]);
  expect(auditarAmpliacion(screen.root as never)).toEqual([]);
  await fireEvent.press(screen.getByText("Usar en un envío"));
  expect(navigation.navigate).toHaveBeenCalledWith("SolicitudEnvio", { cuponCodigo: "TEST" });
});

test("reintenta avisos, conserva el contador ante un fallo y abre el cupón relacionado", async () => {
  let pendientes = 1;
  let error = true;
  api.mockResolvedValueOnce({ exito: false }).mockImplementation(async (url: string) => {
    if (url.endsWith("/leidas")) {
      if (error) return { exito: false };
      pendientes = 0;
    }
    return { exito: true, noLeidas: pendientes, notificaciones: [aviso] };
  });
  await render(<NotificacionesScreen navigation={navigation} />);
  await fireEvent.press(await screen.findByText("Reintentar"));
  expect(await screen.findByText("Hoy")).toBeOnTheScreen();
  await fireEvent.press(screen.getByText("Marcar como leída"));
  expect(await screen.findByText(/No se pudo guardar/)).toBeOnTheScreen();
  expect(screen.getByText("1 sin leer")).toBeOnTheScreen();
  error = false;
  await fireEvent.press(screen.getByText("Marcar todas como leídas"));
  expect(await screen.findByText("Estás al día")).toBeOnTheScreen();
  await fireEvent.press(screen.getByText("Ver cupón"));
  expect(navigation.navigate).toHaveBeenCalledWith("Cuponera", { cuponCodigo: "TEST" });
});

test("Pago revalida el código y lo envía al checkout", async () => {
  api.mockResolvedValue({ exito: true, cupones: [cupon] });
  (iniciarCheckout as jest.Mock).mockResolvedValue({ error: "Prueba" });
  await render(<PagoScreen navigation={navigation} route={route} />);
  expect(await screen.findByText("$800")).toBeOnTheScreen();
  await fireEvent.press(screen.getByText("Mercado Pago"));
  expect(iniciarCheckout).toHaveBeenCalledWith("ENV", "mercadopago", "TEST");
});

test("Pago no cobra el total sin consentimiento si el cupón venció", async () => {
  api.mockResolvedValue({ exito: true, cupones: [{ ...cupon, venceEn: "2020-01-01" }] });
  await render(<PagoScreen navigation={navigation} route={route} />);
  expect(await screen.findByText("Mercado Pago")).toBeDisabled();
  await fireEvent.press(screen.getByText("Continuar sin cupón"));
  expect(screen.getByText("Mercado Pago")).toBeEnabled();
  expect(iniciarCheckout).not.toHaveBeenCalled();
});

test.each(["oscuro", "claro"])("agrupa por fecha local y conserva el contraste de ambos estados en %s", async tema => {
  mockTema = tema;
  const ayer = new Date();
  ayer.setDate(ayer.getDate() - 1);
  api.mockResolvedValue({ exito: true, noLeidas: 1, notificaciones: [aviso,
    { ...aviso, id: 2, tipo: "envio.mensaje", creadaEn: ayer.toISOString(), leidaEn: ayer.toISOString() }] });
  await render(<NotificacionesScreen navigation={navigation} />);
  expect(await screen.findByText("Ayer")).toBeOnTheScreen();
  expect(screen.getByText("Hoy")).toBeOnTheScreen();
  expect(screen.getByText("Leída")).toBeOnTheScreen();
  expect(auditarContraste(screen.root as never, tema === "claro" ? CLARO.fondo : DISENO.fondo)).toEqual([]);
  expect(auditarAmpliacion(screen.root as never)).toEqual([]);
});

test("la grilla se adapta al ancho disponible al rotar o cambiar el tamaño", async () => {
  api.mockResolvedValue({ exito: true, cupones: [cupon] });
  await render(<CuponeraScreen navigation={navigation} />);
  const grilla = await screen.findByTestId("grilla-cupones");
  for (const width of [360, 390, 768, 1024, 1440, 1920, 390]) {
    await fireEvent(grilla, "layout", { nativeEvent: { layout: { width: Math.min(width, 1080) - 32 } } });
    expect(screen.getByTestId("cupon-TEST")).toHaveStyle({ width: width >= 1024 ? "48.5%" : "100%" });
  }
});
