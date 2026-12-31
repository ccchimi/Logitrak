import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import AuditoriaFinanciera from "../admin/AuditoriaFinanciera";
import { llamarApi } from "../../services/api";

jest.mock("../../services/api", () => ({ llamarApi: jest.fn() }));
const api = jest.mocked(llamarApi<{ exito: true; operaciones: unknown[]; siguiente: string | null }>);

test("distingue reintegros pendientes de devueltos y marca operaciones de prueba", async () => {
  const op = { actorId: 8, accion: "reembolso", codigo: "P1", fecha: "2026-10-01T12:00:00Z", moneda: "ARS", monto: "500.50" };
  api.mockResolvedValueOnce({ exito: true, siguiente: "2", operaciones: [
    { ...op, id: "2", resultado: "reembolso_pendiente", modo: "real" },
  ] }).mockResolvedValueOnce({ exito: true, siguiente: null, operaciones: [
    { ...op, id: "1", codigo: "P2", resultado: "reembolsado", modo: "sandbox" },
  ] });
  await render(<AuditoriaFinanciera />);
  expect(api).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText("Ver auditoría financiera"));
  expect(await screen.findByText(/Pendiente de devolución/)).toBeTruthy();
  expect(screen.queryByText(/Devuelto/)).toBeNull();
  await fireEvent.press(screen.getByText("Ver operaciones anteriores"));
  expect(await screen.findByText(/Prueba · Devuelto/)).toBeTruthy();
  expect(api).toHaveBeenLastCalledWith("/api/admin/auditoria-financiera?antes=2", { conAuth: true });
  expect(screen.getByText(/Pendiente de devolución/)).toBeTruthy();
  await fireEvent.press(screen.getByText("Cerrar auditoría financiera"));
  expect(screen.queryByText(/Devuelto/)).toBeNull();
});
