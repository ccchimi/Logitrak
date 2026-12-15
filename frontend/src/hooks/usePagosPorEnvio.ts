import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { listarPaginaEnvios, obtenerEnvio, type Envio } from "../services/enviosService";

export function porPagar(e: Envio, ahora: number) {
  return !e.archivadoEn && e.estado !== "cancelado" &&
    (e.estadoPago === "pendiente" || e.estadoPago === "rechazado") &&
    (!e.pagoVenceEn || Date.parse(e.pagoVenceEn) > ahora);
}

export function usePagosPorEnvio() {
  const [envios, setEnvios] = useState<Envio[]>([]);
  const [siguiente, setSiguiente] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const [verificando, setVerificando] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const [ahora, setAhora] = useState(Date.now);
  const sesion = useRef(0);
  const ocupado = useRef(false);

  const cargar = useCallback(async (cursor: string | null) => {
    if (ocupado.current) return;
    ocupado.current = true;
    const id = sesion.current;
    setCargando(true);
    setError(false);
    setAviso("");
    try {
      const r = await listarPaginaEnvios({ cursor, limite: 10 });
      if (id !== sesion.current) return;
      if (!r.exito) {
        setError(true);
        return;
      }
      const pagina = r.pagina.envios.filter(e => !e.archivadoEn);
      setEnvios(prev => cursor ? [...prev, ...pagina] : pagina);
      setSiguiente(r.pagina.siguiente);
      setAhora(Date.now());
    } catch {
      if (id === sesion.current) setError(true);
    } finally {
      if (id === sesion.current) {
        ocupado.current = false;
        setCargando(false);
      }
    }
  }, []);

  useFocusEffect(useCallback(() => {
    setEnvios([]);
    setSiguiente(null);
    setVerificando(null);
    void cargar(null);
    return () => {
      sesion.current++;
      ocupado.current = false;
    };
  }, [cargar]));

  useFocusEffect(useCallback(() => {
    const vencimiento = envios.reduce((proximo, envio) => {
      if (!envio.pagoVenceEn || !porPagar(envio, ahora)) return proximo;
      return Math.min(proximo, Date.parse(envio.pagoVenceEn));
    }, Infinity);
    if (!Number.isFinite(vencimiento)) return;
    const espera = Math.min(2147483647, Math.max(0, vencimiento - Date.now()));
    const reloj = setTimeout(() => setAhora(Date.now()), espera);
    return () => clearTimeout(reloj);
  }, [envios, ahora]));

  async function verificar(codigo: string, abrir: (envio: Envio) => void) {
    if (ocupado.current) return;
    ocupado.current = true;
    const id = sesion.current;
    setVerificando(codigo);
    setAviso("");
    try {
      const detalle = await obtenerEnvio(codigo);
      if (id !== sesion.current) return;
      if (!detalle) {
        setAviso("No pudimos verificar el envío. Volvé a intentarlo.");
        return;
      }
      const { envio } = detalle;
      const fecha = Date.now();
      setAhora(fecha);
      setEnvios(prev => prev.map(e => e.codigo === codigo ? envio : e).filter(e => !e.archivadoEn));
      if (porPagar(envio, fecha)) abrir(envio);
      else setAviso("El estado del envío cambió. Ya no está disponible para pagar.");
    } catch {
      if (id === sesion.current) setAviso("No pudimos verificar el envío. Volvé a intentarlo.");
    } finally {
      if (id === sesion.current) {
        ocupado.current = false;
        setVerificando(null);
      }
    }
  }

  return { envios, ahora, cargando, error, siguiente, cargar, verificando, verificar, aviso };
}
