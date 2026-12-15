import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import ConfirmarClave from "../perfil/ConfirmarClave";

jest.mock("../../hooks/usePreferencias", () => ({ usePreferencias: () => ({ tema: "oscuro" }) }));
jest.mock("../../hooks/useMovimientoReducido", () => ({ useMovimientoReducido: () => true }));

it("exige una clave y no inicia la eliminación con Enter ni al revelar el texto", async () => {
  const solicitar = jest.fn();
  await render(<ConfirmarClave eliminar solicitar={solicitar} onClose={jest.fn()} alCompletar={jest.fn()} />);
  const boton = () => screen.getByRole("button", { name: "Eliminar mi cuenta definitivamente" });
  const campo = screen.getByLabelText("Contraseña actual");
  expect(boton()).toBeDisabled();
  expect(campo.props.autoComplete).toBe("current-password");
  expect(campo.props.secureTextEntry).toBe(true);
  await fireEvent.changeText(campo, "prueba-ficticia");
  expect(boton()).toBeEnabled();
  await fireEvent(campo, "submitEditing");
  await fireEvent.press(screen.getByLabelText("Mostrar contraseña"));
  expect(campo.props.secureTextEntry).toBe(false);
  await fireEvent.press(screen.getByLabelText("Ocultar contraseña"));
  expect(campo.props.secureTextEntry).toBe(true);
  await fireEvent.changeText(campo, "");
  expect(boton()).toBeDisabled();
  expect(solicitar).not.toHaveBeenCalled();
});

it("conserva la validación y el envío con Enter para la descarga", async () => {
  const solicitar = jest.fn().mockResolvedValue({ exito: false, error: "Clave incorrecta" });
  await render(<ConfirmarClave solicitar={solicitar} onClose={jest.fn()} alCompletar={jest.fn()} />);
  const campo = screen.getByLabelText("Contraseña actual");
  await fireEvent(campo, "submitEditing");
  expect(screen.getByText("Ingresá tu contraseña actual.")).toBeTruthy();
  expect(solicitar).not.toHaveBeenCalled();
  await fireEvent.changeText(campo, "prueba-ficticia");
  await fireEvent(campo, "submitEditing");
  expect(await screen.findByText("Clave incorrecta")).toBeTruthy();
  expect(solicitar).toHaveBeenCalledTimes(1);
});

it("reserva la altura del grupo de contraseña sin aplicar flex con base cero", async () => {
  await render(<ConfirmarClave eliminar solicitar={jest.fn()} onClose={jest.fn()} alCompletar={jest.fn()} />);
  const grupo = screen.getByTestId("campo-logitrak").parent;
  expect(grupo).toHaveStyle({ flexShrink: 0 });
  expect(grupo).not.toHaveStyle({ flex: 0 });
  expect(grupo).not.toHaveStyle({ flex: 1 });
});

it("mantiene rectos el campo con foco y los botones de eliminación y cancelación", async () => {
  await render(<ConfirmarClave eliminar solicitar={jest.fn()} onClose={jest.fn()} alCompletar={jest.fn()} />);
  const campo = screen.getByLabelText("Contraseña actual");
  const marco = screen.getByTestId("campo-logitrak");
  expect(marco).toHaveStyle({ borderRadius: 0, borderWidth: 1 });
  await fireEvent(campo, "focus");
  expect(marco).toHaveStyle({ borderRadius: 0, borderWidth: 2 });
  expect(screen.getByLabelText("Mostrar contraseña")).toBeOnTheScreen();
  for (const name of ["Eliminar mi cuenta definitivamente", "Cancelar"]) {
    expect(screen.getByRole("button", { name })).toHaveStyle({ borderRadius: 0, minHeight: 48 });
  }
});
