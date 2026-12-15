import { act, renderHook } from "@testing-library/react-native";
import { useEnvioUnico } from "../useEnvioUnico";

test("dos envíos simultáneos hacen una sola llamada y un fallo permite reintentar", async () => {
  const avisar = jest.fn();
  const { result } = await renderHook(() => useEnvioUnico(avisar));
  const enviar = jest.fn(async () => "ok").mockRejectedValueOnce(new Error("Sin conexión"));
  await act(async () => {
    await Promise.all([result.current.ejecutar(enviar), result.current.ejecutar(enviar)]);
  });
  expect(enviar).toHaveBeenCalledTimes(1);
  expect(avisar).toHaveBeenCalledTimes(1);
  expect(result.current.cargando).toBe(false);
  await act(async () => {
    expect(await result.current.ejecutar(enviar)).toBe("ok");
  });
  expect(enviar).toHaveBeenCalledTimes(2);
});
