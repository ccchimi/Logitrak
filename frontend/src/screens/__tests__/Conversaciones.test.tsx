import React from "react";
import { Text } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { auditarContraste } from "../../__pruebas__/contraste";
import { DISENO } from "../../theme/diseno";
import { CLARO } from "../../theme/paleta";
import { Hilo } from "../../components/Conversacion";
import SoporteScreen from "../SoporteScreen";
import ChatEnvioScreen from "../ChatEnvioScreen";
import { listarTickets, obtenerTicket } from "../../services/soporteService";
import { escucharMensajes } from "../../services/realtimeSoporte";
import { obtenerChat, enviarMensaje } from "../../services/chatEnvioService";

let mockTema = "oscuro";
jest.mock("../../hooks/usePreferencias", () => ({ usePreferencias: () => ({ tema: mockTema }) }));
jest.mock("../../hooks/useMovimientoReducido", () => ({ useMovimientoReducido: () => true }));
jest.mock("../../services/permisos", () => ({ puede: () => false }));
jest.mock("../../services/soporteService", () => ({ listarTickets: jest.fn(), obtenerTicket: jest.fn() }));
jest.mock("../../services/realtimeSoporte", () => ({ escucharMensajes: jest.fn() }));
jest.mock("../../services/chatEnvioService", () => ({
  obtenerChat: jest.fn(), enviarMensaje: jest.fn(), escucharChat: jest.fn(async () => null),
}));

test("al leer arriba, solo un id nuevo activa el aviso y se puede volver al final", async () => {
  const hilo = (id: number, texto: string) => <Hilo ultimo={id}><Text>{texto}</Text></Hilo>;
  await render(hilo(1, "Enviado"));
  const desplazar = (y: number) => fireEvent.scroll(screen.getByLabelText("Historial de mensajes"), {
    nativeEvent: { contentOffset: { y }, contentSize: { height: 900 }, layoutMeasurement: { height: 400 } },
  });
  await desplazar(500);
  await desplazar(10);
  await screen.rerender(hilo(1, "Leído"));
  expect(screen.queryByText(/Mensajes nuevos/)).toBeNull();
  await screen.rerender(hilo(2, "Respuesta"));
  await fireEvent.press(screen.getByText(/Mensajes nuevos/));
  expect(screen.queryByText(/Mensajes nuevos/)).toBeNull();
});

test("si el chat creció antes del evento de desplazamiento pero nadie subió, sigue los mensajes", async () => {
  const hilo = (id: number) => <Hilo ultimo={id}><Text>Mensaje {id}</Text></Hilo>;
  await render(hilo(1));
  const desplazar = (y: number, alto: number) => fireEvent.scroll(screen.getByLabelText("Historial de mensajes"), {
    nativeEvent: { contentOffset: { y }, contentSize: { height: alto }, layoutMeasurement: { height: 400 } },
  });
  await desplazar(500, 900);
  // Boxy agregó otra tanda: el final quedó 200 px más abajo, pero la vista no subió.
  await desplazar(500, 1100);
  await screen.rerender(hilo(2));
  expect(screen.queryByText(/Mensajes nuevos/)).toBeNull();
});

test("soporte distingue error de lista vacía y espera confirmación del canal", async () => {
  const ticket = { id: 1, estado: "bot", codigo: "TEST", asunto: "Consulta de prueba",
    categoria: "otro", ultimoMensajeEn: new Date().toISOString() };
  (listarTickets as jest.Mock).mockResolvedValueOnce(null).mockResolvedValue([ticket]);
  (obtenerTicket as jest.Mock).mockResolvedValue({ ticket, mensajes: [] });
  (escucharMensajes as jest.Mock).mockResolvedValue({ cerrar: jest.fn() });
  await render(<SoporteScreen />);
  await fireEvent.press(await screen.findByText(/Reintentar/));
  await fireEvent.press(await screen.findByText(ticket.asunto));
  expect(await screen.findByText(/Actualizando cada/)).toBeTruthy();
  const conexion = (escucharMensajes as jest.Mock).mock.calls[0][2];
  await act(async () => conexion(true));
  expect(screen.getByText(/Conectado en tiempo real/)).toBeTruthy();
  await act(async () => conexion(false));
  expect(screen.getByText(/Actualizando cada/)).toBeTruthy();
  await fireEvent.press(screen.getByLabelText("Volver a tus consultas"));
  expect(await screen.findByText("Centro de ayuda")).toBeTruthy();
});

test("el chat abre el detalle correcto y preserva el borrador si falla el envío", async () => {
  (obtenerChat as jest.Mock).mockResolvedValue({ exito: true, chat: {
    envioId: 9, abierto: true, rol: "cliente", contraparte: { nombre: "Prueba", rol: "chofer" },
  }, mensajes: [] });
  (enviarMensaje as jest.Mock).mockResolvedValue({ exito: false, error: "Falló el envío" });
  const navigate = jest.fn();
  await render(<ChatEnvioScreen route={{ params: { codigo: "TEST" } }} navigation={{ navigate }} />);
  await fireEvent.changeText(await screen.findByLabelText("Mensaje"), "Hola");
  await fireEvent.press(screen.getByLabelText("Enviar mensaje"));
  expect(await screen.findByText("Falló el envío")).toBeTruthy();
  expect(screen.getByLabelText("Mensaje").props.value).toBe("Hola");
  await fireEvent.press(screen.getByLabelText("Ver detalle del envío"));
  expect(navigate).toHaveBeenCalledWith("DetalleEnvio", { codigo: "TEST" });
});

test.each(["oscuro", "claro"])("contraste en ayuda y en mensajes del envío, tema %s", async tema => {
  mockTema = tema;
  const fondo = tema === "claro" ? CLARO.fondo : DISENO.fondo;
  (listarTickets as jest.Mock).mockResolvedValue([{
    codigo: "TEST", estado: "escalado", asunto: "Pregunta", ultimoMensajeEn: new Date().toISOString(),
  }]);
  await render(<SoporteScreen />);
  await screen.findByText("Pregunta");
  expect(auditarContraste(screen.root as never, fondo)).toEqual([]);
  await screen.unmount();
  (obtenerChat as jest.Mock).mockResolvedValue({ exito: true, chat: {
    envioId: 8, abierto: true, rol: "chofer", contraparte: { nombre: "Prueba", rol: "cliente" },
  }, mensajes: [true, false].map((propio, id) => ({
    id, propio, texto: "Texto " + id, creadoEn: new Date().toISOString(),
  })) });
  await render(<ChatEnvioScreen route={{ params: { codigo: "TEST" } }} navigation={{ navigate: jest.fn() }} />);
  await screen.findByText("Texto 1");
  expect(auditarContraste(screen.root as never, fondo)).toEqual([]);
});
