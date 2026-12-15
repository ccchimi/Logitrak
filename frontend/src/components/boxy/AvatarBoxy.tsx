import { useTema } from "../../hooks/useTema";
import React from "react";
import { View } from "react-native";
import BoxyMark from "../BoxyMark";
import { styles } from "../../styles/SolicitudEnvioStyles";

export default React.memo(function AvatarBoxy() {
  const tema = useTema();
  return (
    <View style={tema.estilo(styles.boxyLogoWrapper)}>
      <BoxyMark size={42} expresion="pensando" />
    </View>
  );
});
