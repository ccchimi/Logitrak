import { useCallback, useEffect, useRef, useState } from "react";

export type Navegacion = {
  navigate: (ruta: string, params?: Record<string, unknown>) => void;
  isFocused?: () => boolean;
  addListener?: (evento: "focus", fn: () => void) => () => void;
};

export function useConsultaPantalla<T>(consulta: () => Promise<T | null>, navigation: Navegacion) {
  const [datos, setDatos] = useState<T | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const pendiente = useRef(false);

  const cargar = useCallback(async () => {
    if (pendiente.current) return;
    pendiente.current = true;
    setCargando(true);
    setError(false);
    try {
      const respuesta = await consulta();
      setDatos(respuesta);
      setError(respuesta === null);
    } catch {
      setDatos(null);
      setError(true);
    } finally {
      pendiente.current = false;
      setCargando(false);
    }
  }, [consulta]);

  useEffect(() => {
    let montado = true;
    const cancelar = navigation.addListener?.("focus", cargar);
    void Promise.resolve().then(() => {
      if (montado) void cargar();
    });
    return () => {
      montado = false;
      cancelar?.();
    };
  }, [navigation, cargar]);

  return { datos, setDatos, cargando, error, cargar };
}
