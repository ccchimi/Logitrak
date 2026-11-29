import React from "react";
import { Text, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { useTema } from "../../hooks/useTema";
import { styles } from "../../styles/SolicitudEnvioStyles";

export default function BotonNuevaCotizacion({ onPress }: { onPress: () => void }) {
  const tema = useTema();
  const angosto = useWindowDimensions().width < 600;
  return (
    <View style={tema.estilo([styles.finalActions, angosto && styles.composerAngosto])}>
      <TouchableOpacity style={tema.estilo(styles.restartButton)} onPress={onPress}>
        <Text style={tema.estilo(styles.restartButtonText)}>Nueva cotización</Text>
      </TouchableOpacity>
    </View>
  );
}
