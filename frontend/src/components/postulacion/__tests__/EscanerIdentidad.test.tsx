import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { useCameraPermissions } from "expo-camera";
import EscanerIdentidad from "../../EscanerIdentidad";

jest.mock("@react-native-ml-kit/face-detection", () => ({ detect: jest.fn() }));
jest.mock("expo-camera", () => {
  const { View } = require("react-native");
  return { CameraView: View, useCameraPermissions: jest.fn() };
});

const props = {
  visible: true, dni: "30111222", nombreCompleto: "Juan Perez",
  onCompletar: jest.fn(), onCancelar: jest.fn(),
};
const permisos = useCameraPermissions as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  permisos.mockReturnValue([{ granted: true }]);
});

test("si no se puede volver a pedir permiso ofrece ajustes y cancelar", async () => {
  permisos.mockReturnValue([{ granted: false, status: "denied", canAskAgain: false }]);
  await render(<EscanerIdentidad {...props} />);
  expect(screen.getByText("Abrir ajustes")).toBeOnTheScreen();
  await fireEvent.press(screen.getByText("Cancelar"));
  expect(props.onCancelar).toHaveBeenCalledTimes(1);
  expect(props.onCompletar).not.toHaveBeenCalled();
});

test("la cámara se puede volver a iniciar sin dar por válido el documento", async () => {
  await render(<EscanerIdentidad {...props} />);
  await fireEvent(screen.getByLabelText("Cámara de verificación"), "mountError");
  expect(await screen.findByRole("alert")).toHaveTextContent(/no está disponible/);
  await fireEvent.press(screen.getByText("Reintentar cámara"));
  expect(screen.getByText(/Paso 1 de 3/)).toBeOnTheScreen();
  expect(props.onCompletar).not.toHaveBeenCalled();
});

test("un código ilegible o un DNI distinto mantienen el escáner en el primer paso", async () => {
  await render(<EscanerIdentidad {...props} />);
  const visor = screen.getByLabelText("Cámara de verificación");
  await fireEvent(visor, "cameraReady");
  await fireEvent(visor, "barcodeScanned", { data: "ilegible" });
  expect(await screen.findByRole("alert")).toHaveTextContent(/PDF417/);
  await fireEvent(visor, "barcodeScanned", { data: "00123456789@PEREZ@JUAN@M@30111223@A@01/01/1990@01/01/2020" });
  expect(await screen.findByRole("alert")).toHaveTextContent(/no coincide/);
  expect(screen.queryByText("Capturar frente")).toBeNull();
  expect(props.onCompletar).not.toHaveBeenCalled();
});

test.each([
  [360, 800, 2], [390, 844, 1], [768, 1024, 1], [1024, 768, 1],
  [1440, 900, 1], [1920, 1080, 1], [800, 360, 1], [844, 390, 2],
])("mantiene progreso, visor y salida en %i × %i con escala %i", async (width, height, fontScale) => {
  const dimensiones = jest.spyOn(require("react-native"), "useWindowDimensions")
    .mockReturnValue({ width, height, scale: 1, fontScale });
  try {
    await render(<EscanerIdentidad {...props} />);
    expect(screen.getByRole("progressbar")).toBeOnTheScreen();
    expect(screen.getByLabelText("Cámara de verificación")).toBeOnTheScreen();
    await fireEvent.press(screen.getByText("Cancelar"));
    expect(props.onCancelar).toHaveBeenCalledTimes(1);
  } finally {
    dimensiones.mockRestore();
  }
});
