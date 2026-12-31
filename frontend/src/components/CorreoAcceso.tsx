import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useTema } from "../hooks/useTema";
import { useEnvioUnico } from "../hooks/useEnvioUnico";
import { llamarApi } from "../services/api";
import CampoFormulario from "./CampoFormulario";
import Boton from "./Boton";

function enviar(ruta: string, cuerpo: Record<string, string>, conAuth = false) {
  return llamarApi<{ exito: true; mensaje: string }>("/api/correo/" + ruta, {
    metodo: "POST", conAuth, cuerpo,
  });
}

export function SolicitarCorreo({ usuario }: { usuario?: () => string }) {
  const tema = useTema();
  const [aviso, avisar] = useState("");
  const { ejecutar, cargando } = useEnvioUnico(avisar);
  async function solicitar() {
    const nombre = usuario?.().trim();
    if (usuario && !nombre) return avisar("Ingresá tu usuario para solicitar el enlace.");
    const r = await ejecutar(() => nombre
      ? enviar("recuperar", { usuario: nombre })
      : enviar("verificar", {}, true));
    if (r) avisar(r.exito ? r.mensaje : r.error);
  }
  return (
    <View style={{ gap: 10, marginVertical: 12 }}>
      <Boton texto={usuario ? "Enviar enlace a mi correo verificado" : "Verificar mi correo para recuperar el acceso"}
        ocupado={cargando} secundario onPress={solicitar} />
      {!!aviso && <Text accessibilityLiveRegion="polite" style={{ color: tema.colores.texto }}>{aviso}</Text>}
    </View>
  );
}

export function ConfirmarCorreo({ tipo, token }: { tipo: string; token: string }) {
  const tema = useTema();
  const [clave, escribir] = useState("");
  const [confirmacion, repetir] = useState("");
  const [aviso, avisar] = useState("");
  const [listo, terminar] = useState(false);
  const { ejecutar, cargando } = useEnvioUnico(avisar);
  const recuperar = tipo === "recuperar";
  const cambiar = tipo === "cambiar";
  async function confirmar() {
    if (!clave) return avisar("Completá tu contraseña.");
    if (recuperar && (clave.length < 8 || clave !== confirmacion)) {
      return avisar("Usá al menos 8 caracteres y repetí la misma contraseña.");
    }
    const r = await ejecutar(() => recuperar
      ? enviar("confirmar", { tipo, token, nueva: clave, confirmacion })
      : enviar("confirmar", { tipo, token, contrasenaActual: clave }));
    if (!r) return;
    avisar(r.exito ? r.mensaje : r.error);
    if (r.exito) {
      escribir("");
      repetir("");
      terminar(true);
    }
  }
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24 }}>
      <View style={{ width: "100%", maxWidth: 460, alignSelf: "center", gap: 16 }}>
        <Text accessibilityRole="header" style={{ fontSize: 24, color: tema.colores.texto }}>
          {recuperar ? "Cambiar contraseña" : "Verificar correo de Logitrak"}
        </Text>
        {cambiar && !listo && <Text style={{ color: tema.colores.texto }}>
          Confirmá solo si pediste usar esta nueva dirección en tu cuenta. Reemplazará tu correo anterior.
        </Text>}
        {!listo && <>
          <CampoFormulario apilado revelarClave label={recuperar ? "Nueva contraseña" : "Contraseña actual"}
            value={clave} onChangeText={escribir} autoCapitalize="none" autoCorrect={false} />
          {recuperar && <CampoFormulario apilado revelarClave label="Repetir contraseña"
            value={confirmacion} onChangeText={repetir} autoCapitalize="none" autoCorrect={false} />}
          <Boton texto={recuperar ? "Guardar contraseña" : "Confirmar correo"} onPress={confirmar} ocupado={cargando} />
        </>}
        {!!aviso && <Text accessibilityRole="alert" style={{ color: tema.colores.texto }}>{aviso}</Text>}
        <Boton secundario texto="Volver a Logitrak" onPress={() => window.location.reload()} />
      </View>
    </ScrollView>
  );
}
