import React from "react";
import { Dimensions } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import Inicio from "../Inicio";

jest.mock("../../hooks/usePreferencias", () => ({ usePreferencias: () => ({ tema: "oscuro" }) }));
jest.mock("../../hooks/useFuentesApp", () => ({ avisarPortadaLista: jest.fn() }));
jest.mock("../../hooks/useMovimientoReducido", () => ({ useMovimientoReducido: () => true }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 24, bottom: 20, left: 0, right: 0 }),
}));

afterEach(() => jest.restoreAllMocks());

test.each([[360, 2], [1440, 1]])("portada de prueba con ancho %i y escala %i", async (width, fontScale) => {
  jest.spyOn(Dimensions, "get").mockReturnValue({ width, height: 800, scale: 1, fontScale });
  const login = jest.fn();
  const registro = jest.fn();
  const abrir = jest.fn();
  await render(<Inicio onGoLogin={login} onGoRegistro={registro} onAbrirPagina={abrir} />);
  expect(screen.getByText("Versión de demostración")).toBeOnTheScreen();
  expect(screen.queryByText(/50k\+|NovaRetail|98%|^Planes$/)).toBeNull();
  await fireEvent.press(screen.getByText("Empezar ahora"));
  expect(login).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByText("Crear cuenta"));
  expect(registro).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByText("Política de privacidad"));
  expect(abrir).toHaveBeenCalledWith("privacidad");
});
