import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { llamarApi } from "../../services/api";
import { ConfirmarCorreo, SolicitarCorreo } from "../CorreoAcceso";

jest.mock("../../services/api", () => ({ llamarApi: jest.fn() }));
jest.mock("../../hooks/usePreferencias", () => ({ usePreferencias: () => ({ tema: "oscuro" }) }));
beforeEach(() => {
  jest.clearAllMocks();
  (llamarApi as jest.Mock).mockResolvedValue({ exito: true, mensaje: "Operación completada" });
});

test("la solicitud pública usa solo el usuario", async () => {
  await render(<SolicitarCorreo usuario={() => " ana "} />);
  await fireEvent.press(screen.getByText("Enviar enlace a mi correo verificado"));
  expect(llamarApi).toHaveBeenCalledWith("/api/correo/recuperar", {
    metodo: "POST", conAuth: false, cuerpo: { usuario: "ana" },
  });
});

test("abrir el enlace no lo consume y se verifica la repetición", async () => {
  await render(<ConfirmarCorreo tipo="recuperar" token="ejemplo" />);
  expect(llamarApi).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText("Nueva contraseña"), "Ejemplo123");
  await fireEvent.press(screen.getByText("Guardar contraseña"));
  expect(llamarApi).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText("Repetir contraseña"), "Ejemplo123");
  await fireEvent.press(screen.getByText("Guardar contraseña"));
  expect(await screen.findByText("Operación completada")).toBeOnTheScreen();
  expect(screen.queryByLabelText("Nueva contraseña")).toBeNull();
});
