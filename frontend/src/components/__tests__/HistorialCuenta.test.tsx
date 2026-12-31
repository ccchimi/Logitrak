import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import HistorialCuenta from "../admin/HistorialCuenta";
import { llamarApi } from "../../services/api";

jest.mock("../../services/api", () => ({ llamarApi: jest.fn() }));
const api = jest.mocked(llamarApi<{ exito: true; siguiente: string | null; operaciones: unknown[] }>);
beforeEach(() => jest.resetAllMocks());

test("carga a pedido, reintenta la página fallida y conserva las operaciones previas", async () => {
  api.mockResolvedValueOnce({
    exito: true, siguiente: "45",
    operaciones: [{ id: "45", accion: "perfil", campos: ["nombreCompleto"], fecha: "2026-01-01T00:00:00Z", actorId: 1 }],
  }).mockResolvedValueOnce({ exito: false, error: "Error" }).mockResolvedValueOnce({
    exito: true, siguiente: null,
    operaciones: [{ id: "44", accion: "contrasena_temporal", fecha: "2025-12-01T00:00:00Z", actorId: null }],
  });
  await render(<HistorialCuenta usuarioId={3} />);
  expect(api).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText("Ver historial administrativo"));
  expect(await screen.findByText("Editó nombre")).toBeTruthy();
  await fireEvent.press(screen.getByText("Ver operaciones anteriores"));
  await fireEvent.press(await screen.findByText("Reintentar"));
  expect(await screen.findByText("Generó una contraseña temporal")).toBeTruthy();
  expect(api).toHaveBeenLastCalledWith("/api/admin/usuarios/3/auditoria?antes=45", { conAuth: true });
  expect(screen.getByText("Editó nombre")).toBeTruthy();
  expect(screen.queryByText("Ver operaciones anteriores")).toBeNull();
  await fireEvent.press(screen.getByText("Ocultar historial"));
  expect(screen.queryByText("Editó nombre")).toBeNull();
});

test("informa cuando la cuenta no tiene operaciones", async () => {
  api.mockResolvedValueOnce({ exito: true, siguiente: null, operaciones: [] });
  await render(<HistorialCuenta usuarioId={7} />);
  await fireEvent.press(screen.getByText("Ver historial administrativo"));
  expect(await screen.findByText("Sin operaciones registradas.")).toBeTruthy();
});
