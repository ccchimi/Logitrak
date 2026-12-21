import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { scanFromURLAsync, useCameraPermissions } from "expo-camera";
import { launchImageLibraryAsync } from "expo-image-picker";
import EscanerIdentidad from "../../EscanerIdentidad";

jest.mock("@react-native-ml-kit/face-detection", () => ({ detect: jest.fn() }));
jest.mock("expo-camera", () => {
  const { View } = require("react-native");
  return { CameraView: View, useCameraPermissions: jest.fn(), scanFromURLAsync: jest.fn() };
});
jest.mock("expo-image-picker", () => ({ launchImageLibraryAsync: jest.fn() }));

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

const DORSO = "00123456789@PEREZ@JUAN@M@30111222@A@01/01/1990@01/01/2020";
const galeria = launchImageLibraryAsync as jest.Mock;
const leerFoto = scanFromURLAsync as jest.Mock;

describe("subir fotos en lugar de usar la cámara en vivo", () => {
  test("una foto del dorso se lee igual que con la cámara y otra del frente lleva a la selfie", async () => {
    galeria.mockResolvedValueOnce({ canceled: false, assets: [{ uri: "file://dorso.jpg" }] });
    leerFoto.mockResolvedValueOnce([{ type: "pdf417", data: DORSO }]);
    await render(<EscanerIdentidad {...props} />);

    await fireEvent.press(screen.getByText("Subir foto del dorso"));
    expect(await screen.findByText(/Paso 2 de 3/)).toBeOnTheScreen();
    expect(leerFoto).toHaveBeenCalledWith("file://dorso.jpg", ["pdf417"]);

    galeria.mockResolvedValueOnce({ canceled: false, assets: [{ uri: "file://frente.jpg", base64: "AAAA" }] });
    await fireEvent.press(screen.getByText("Subir foto del frente"));
    expect(await screen.findByText(/Paso 3 de 3/)).toBeOnTheScreen();
    expect(screen.queryByText("Subir foto del frente")).toBeNull();
    expect(props.onCompletar).not.toHaveBeenCalled();
  });

  test("si la foto no tiene un código legible avisa y sigue en el primer paso", async () => {
    galeria.mockResolvedValueOnce({ canceled: false, assets: [{ uri: "file://borrosa.jpg" }] });
    leerFoto.mockResolvedValueOnce([]);
    await render(<EscanerIdentidad {...props} />);
    await fireEvent.press(screen.getByText("Subir foto del dorso"));
    expect(await screen.findByRole("alert")).toHaveTextContent(/No encontramos el código/);
    expect(screen.getByText(/Paso 1 de 3/)).toBeOnTheScreen();
  });

  test("una foto de otro DNI no pasa el cruce de datos", async () => {
    galeria.mockResolvedValueOnce({ canceled: false, assets: [{ uri: "file://otro.jpg" }] });
    leerFoto.mockResolvedValueOnce([{ type: "pdf417", data: DORSO.replace("30111222", "30111223") }]);
    await render(<EscanerIdentidad {...props} />);
    await fireEvent.press(screen.getByText("Subir foto del dorso"));
    expect(await screen.findByRole("alert")).toHaveTextContent(/no coincide/);
    expect(screen.getByText(/Paso 1 de 3/)).toBeOnTheScreen();
  });

  test("con la cámara caída igual ofrece subir la foto", async () => {
    await render(<EscanerIdentidad {...props} />);
    await fireEvent(screen.getByLabelText("Cámara de verificación"), "mountError");
    expect(screen.getByText("Subir foto del dorso")).toBeOnTheScreen();
  });
});
