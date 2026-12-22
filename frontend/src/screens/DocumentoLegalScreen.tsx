import React from "react";
import { Linking, Text } from "react-native";
import PaginaLegal, { Parrafo, TituloSeccion } from "../components/legal/PaginaLegal";
import Boton from "../components/Boton";
import { useTema } from "../hooks/useTema";
import { DISENO as D } from "../theme/diseno";
import {
  DOCUMENTOS_LEGALES,
  URL_AAIP,
  URL_RECLAMOS_CONSUMO,
  fechaVersionLegal,
  type ClaveDocumento,
} from "../constants/legal";

/** Términos y condiciones, política de privacidad o cómo eliminar la cuenta. */
export function DocumentoLegal({
  documento,
  alVolver,
  alIniciarSesion,
}: {
  documento: ClaveDocumento;
  alVolver: () => void;
  alIniciarSesion?: () => void;
}) {
  const tema = useTema();
  const doc = DOCUMENTOS_LEGALES[documento];
  const enlace = (texto: string, url: string) => (
    <Text
      accessibilityRole="link"
      onPress={() => void Linking.openURL(url).catch(() => {})}
      style={tema.estilo({ color: D.amarillo, textDecorationLine: "underline" })}
    >
      {texto}
    </Text>
  );
  return (
    <PaginaLegal titulo={doc.titulo} bajada={`${doc.resumen} Vigente desde el ${fechaVersionLegal()}.`} alVolver={alVolver}>
      {doc.secciones.map((sec) => (
        <React.Fragment key={sec.titulo}>
          <TituloSeccion>{sec.titulo}</TituloSeccion>
          {sec.parrafos.map((p) => (
            <Parrafo key={p.slice(0, 40)}>{p}</Parrafo>
          ))}
        </React.Fragment>
      ))}
      {documento === "eliminar-cuenta" ? (
        alIniciarSesion && <Boton texto="Iniciar sesión para eliminarla" onPress={alIniciarSesion} />
      ) : (
        <Parrafo>
          {documento === "privacidad"
            ? enlace("Sitio de la Agencia de Acceso a la Información Pública", URL_AAIP)
            : enlace("Defensa de las y los consumidores. Para reclamos ingrese aquí", URL_RECLAMOS_CONSUMO)}
        </Parrafo>
      )}
    </PaginaLegal>
  );
}

type Navegacion = { canGoBack: () => boolean; goBack: () => void; navigate: (ruta: string) => void };

export default function DocumentoLegalScreen({
  navigation,
  route,
}: {
  navigation: Navegacion;
  route?: { params?: { documento?: string } };
}) {
  const pedido = route?.params?.documento;
  const documento: ClaveDocumento = pedido === "privacidad" || pedido === "eliminar-cuenta" ? pedido : "terminos";
  const volver = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate("Login"));
  return <DocumentoLegal documento={documento} alVolver={volver} />;
}
