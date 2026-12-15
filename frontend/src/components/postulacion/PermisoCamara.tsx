import React, { useState } from "react";
import { ActivityIndicator, Linking, Platform, Text } from "react-native";
import { useCameraPermissions } from "expo-camera";
import { useTema } from "../../hooks/useTema";
import { DISENO as D } from "../../theme/diseno";
import Boton from "../Boton";
import Icono from "../Icono";

export default function PermisoCamara({ children }: React.PropsWithChildren) {
  const { colores } = useTema();
  const web = Platform.OS === "web";
  const consultarAlInicio = !web || !!globalThis.navigator?.permissions?.query;
  const [permiso, pedir, consultar] = useCameraPermissions({ get: consultarAlInicio });
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  if (web && !globalThis.navigator?.mediaDevices?.getUserMedia) {
    return (
      <Text accessibilityRole="alert" style={{ color: colores.error, fontFamily: D.cuerpo }}>
        La cámara no está disponible. Abrí el enlace en un navegador compatible y verificá que la dirección use HTTPS.
      </Text>
    );
  }
  if (!permiso && consultarAlInicio) return <ActivityIndicator accessibilityLabel="Consultando permisos" color={colores.acento} />;
  if (permiso?.granted) return <>{children}</>;

  const bloqueado = !web && !permiso?.canAskAgain;
  const solicitar = async (ajustes = false) => {
    if (ocupado) return;
    setOcupado(true);
    setError("");
    try {
      if (ajustes) await Linking.openSettings();
      else if (bloqueado) await consultar();
      else await pedir();
    } catch {
      setError("No pudimos acceder a la cámara. Revisá los permisos y cerrá otras aplicaciones que estén usándola.");
    } finally {
      setOcupado(false);
    }
  };

  let ayuda = "Para leer el DNI y tomar las fotos, permití el acceso a la cámara cuando se te solicite.";
  if (permiso?.status === "denied") {
    ayuda = web
      ? "El acceso está bloqueado. En los permisos de este sitio, habilitá la cámara y volvé a intentar."
      : "Habilitá la cámara para Logitrak en los ajustes del dispositivo y volvé a comprobar el permiso.";
  }
  return (
    <>
      <Icono nombre="camara" color={colores.acento} size={36} />
      <Text accessibilityRole="header" style={{ fontFamily: D.titulo, color: colores.texto, fontSize: 22 }}>
        Necesitamos la cámara
      </Text>
      <Text style={{ fontFamily: D.cuerpo, color: colores.secundario, fontSize: 16 }}>{ayuda}</Text>
      {!!error && <Text accessibilityRole="alert" style={{ color: colores.error }}>{error}</Text>}
      {bloqueado && <Boton texto="Abrir ajustes" disabled={ocupado} onPress={() => void solicitar(true)} />}
      <Boton texto={bloqueado ? "Comprobar permiso" : "Permitir cámara"} ocupado={ocupado}
        secundario={bloqueado} onPress={() => void solicitar()} />
    </>
  );
}
