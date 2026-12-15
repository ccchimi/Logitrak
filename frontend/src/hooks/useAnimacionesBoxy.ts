import { useEffect, useRef } from "react";
import { Animated, Easing } from "react-native";
import { useMovimientoReducido } from "./useMovimientoReducido";

const ida = (valor: Animated.Value, hasta: number, ms: number) =>
  Animated.timing(valor, {
    toValue: hasta,
    duration: ms,
    easing: Easing.inOut(Easing.ease),
    useNativeDriver: true,
  });

export function useAnimacionesBoxy(pensando: boolean) {
  const reducido = useMovimientoReducido();
  const opacidadPensando = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    opacidadPensando.setValue(1);
    if (reducido || !pensando) return;
    const titileo = Animated.loop(
      Animated.sequence([
        ida(opacidadPensando, 0.8, 650),
        ida(opacidadPensando, 1, 650),
      ]),
    );
    titileo.start();
    return () => titileo.stop();
  }, [opacidadPensando, reducido, pensando]);

  return { opacidadPensando };
}
