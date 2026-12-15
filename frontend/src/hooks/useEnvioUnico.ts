import { useRef, useState } from "react";

export function useEnvioUnico(alFallar: (mensaje: string) => void) {
  const ocupado = useRef(false);
  const [cargando, setCargando] = useState(false);

  async function ejecutar<T>(operacion: () => Promise<T>): Promise<T | undefined> {
    if (ocupado.current) return;
    ocupado.current = true;
    setCargando(true);
    try {
      return await operacion();
    } catch {
      alFallar("No pudimos completar la solicitud. Revisá tu conexión y volvé a intentar.");
    } finally {
      ocupado.current = false;
      setCargando(false);
    }
  }

  return { cargando, ejecutar };
}
