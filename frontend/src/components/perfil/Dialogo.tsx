import React, { useEffect, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useMovimientoReducido } from "../../hooks/useMovimientoReducido";
import { useTema } from "../../hooks/useTema";
import type { RefView } from "../../types/refs";
import Icono, { type NombreIcono } from "../Icono";
import Boton from "../Boton";
import Transicion from "../Transicion";
import { s } from "./estilos";
import EvitarTeclado from "../EvitarTeclado";
import { CIERRE_TECLADO } from "../../constants/teclado";

interface Props {
  titulo: string;
  icono: NombreIcono;
  etapa?: string;
  ocupado?: boolean;
  peligro?: boolean;
  onCerrar: () => void;
  children: React.ReactNode;
}

export default function Dialogo({ titulo, icono, etapa, ocupado, peligro, onCerrar, children }: Props) {
  const tema = useTema();
  const reducido = useMovimientoReducido();
  const { width, height } = useWindowDimensions();
  const compacto = width < 480 || height < 500;
  const panel = useRef<RefView>(null);
  const enfocar = () => panel.current?.focus();
  useEffect(() => {
    const frame = requestAnimationFrame(enfocar);
    return () => cancelAnimationFrame(frame);
  }, [etapa]);
  return (
    <Modal visible transparent accessibilityLabel={titulo}
      supportedOrientations={["portrait", "portrait-upside-down", "landscape-left", "landscape-right"]}
      animationType={reducido ? "none" : "fade"}
      onRequestClose={() => { if (!ocupado) onCerrar(); }} onShow={enfocar}>
      <EvitarTeclado style={s.overlay}>
        <View ref={panel} tabIndex={-1} accessibilityViewIsModal
          accessibilityLabel={titulo} style={tema.estilo(s.dialog)}>
          <ScrollView key={etapa ?? titulo} keyboardShouldPersistTaps="handled" keyboardDismissMode={CIERRE_TECLADO}
            contentContainerStyle={{ padding: compacto ? 16 : 26, gap: 16 }}>
            <View style={s.dialogHeader}>
              <View style={tema.estilo(s.icon)}>
                <Icono nombre={icono} color={peligro ? tema.colores.error : tema.colores.acento} size={21} />
              </View>
              <View style={s.rowText}>
                {!!etapa && <Text accessibilityLiveRegion="polite" style={tema.estilo(s.step)}>{etapa}</Text>}
                <Text accessibilityRole="header" style={tema.estilo(s.heading)}>{titulo}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Cerrar ventana" disabled={ocupado}
                onPress={onCerrar} style={({ pressed }) => [s.close, { opacity: ocupado || pressed ? 0.45 : 1 }]}>
                <Icono nombre="close" size={21} />
              </Pressable>
            </View>
            <Transicion cambio={etapa} style={{ gap: 16 }}>{children}</Transicion>
          </ScrollView>
        </View>
      </EvitarTeclado>
    </Modal>
  );
}

export function Acciones({ texto, ocupado, deshabilitado, peligro, onCerrar, onConfirmar }: {
  texto: string; ocupado: boolean; deshabilitado?: boolean; peligro?: boolean; onCerrar: () => void; onConfirmar: () => void;
}) {
  return (
    <View style={{ gap: 10 }}>
      <Boton texto={texto} disabled={deshabilitado} peligro={peligro} ocupado={ocupado} onPress={onConfirmar} />
      <Boton texto="Cancelar" secundario disabled={ocupado} onPress={onCerrar} />
    </View>
  );
}

export function useOperacion() {
  const bloqueo = useRef(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const ejecutar = async (accion: () => Promise<void>) => {
    if (bloqueo.current) return;
    bloqueo.current = true;
    setOcupado(true);
    setError("");
    try {
      await accion();
    } catch {
      setError("No pudimos completar la operación. Revisá tu conexión e intentá de nuevo.");
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  };
  return { ocupado, error, setError, ejecutar };
}
