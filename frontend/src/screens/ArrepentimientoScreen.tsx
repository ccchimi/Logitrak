import React, { useState } from "react";
import { Text, View } from "react-native";
import PaginaLegal, { Parrafo } from "../components/legal/PaginaLegal";
import CampoFormulario from "../components/CampoFormulario";
import Boton from "../components/Boton";
import { useTema } from "../hooks/useTema";
import { DISENO as D, RADIOS } from "../theme/diseno";
import { codigoEnvioValido, contactoValido, normalizarCodigoEnvio } from "../helpers/paginasPublicas";
import { enviarArrepentimiento } from "../services/legalService";

type Errores = Partial<Record<"nombre" | "contacto" | "codigoEnvio", string>>;

export function validarArrepentimiento(d: { nombre: string; contacto: string; codigoEnvio: string }): Errores {
  const errores: Errores = {};
  if (d.nombre.trim().length < 3) errores.nombre = "Ingresá tu nombre y apellido.";
  if (!contactoValido(d.contacto)) errores.contacto = "Dejanos un email o un teléfono para contactarte.";
  if (d.codigoEnvio.trim() && !codigoEnvioValido(d.codigoEnvio)) {
    errores.codigoEnvio = "El código del envío tiene la forma TRK-2026-000123.";
  }
  return errores;
}

/**
 * Botón de arrepentimiento (Resolución 424/2020): se pide sin iniciar sesión y
 * devuelve un código en el momento.
 */
export function Arrepentimiento({ alVolver }: { alVolver: () => void }) {
  const tema = useTema();
  const [nombre, setNombre] = useState("");
  const [contacto, setContacto] = useState("");
  const [codigoEnvio, setCodigoEnvio] = useState("");
  const [detalle, setDetalle] = useState("");
  const [errores, setErrores] = useState<Errores>({});
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<{ codigo: string; mensaje: string } | null>(null);

  const enviar = async () => {
    if (enviando) return;
    const nuevos = validarArrepentimiento({ nombre, contacto, codigoEnvio });
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;
    setEnviando(true);
    setError("");
    const r = await enviarArrepentimiento({
      nombre: nombre.trim(),
      contacto: contacto.trim(),
      codigoEnvio: codigoEnvio.trim() ? normalizarCodigoEnvio(codigoEnvio) : undefined,
      detalle: detalle.trim() || undefined,
    });
    setEnviando(false);
    if (r.exito) setResultado({ codigo: r.codigo, mensaje: r.mensaje });
    else setError(r.error);
  };

  if (resultado) {
    return (
      <PaginaLegal titulo="Recibimos tu pedido" alVolver={alVolver}>
        <View
          accessibilityLiveRegion="polite"
          style={tema.estilo({
            backgroundColor: D.profundo,
            borderRadius: RADIOS.tarjeta,
            borderWidth: 1,
            borderColor: D.amarillo,
            padding: 18,
            gap: 8,
            marginBottom: 16,
          })}
        >
          <Text style={tema.estilo({ color: D.secundario, fontFamily: D.medio, fontSize: 14 })}>Tu código de seguimiento</Text>
          <Text selectable style={tema.estilo({ color: D.amarillo, fontFamily: D.negrita, fontSize: 26 })}>
            {resultado.codigo}
          </Text>
        </View>
        <Parrafo>{resultado.mensaje}</Parrafo>
        <Parrafo>
          La devolución se hace por el mismo medio de pago y no tiene costo para vos. Si tenés cuenta, también vas a ver el
          pedido en Soporte.
        </Parrafo>
        <Boton texto="Volver al inicio" onPress={alVolver} />
      </PaginaLegal>
    );
  }

  return (
    <PaginaLegal
      titulo="Botón de arrepentimiento"
      bajada="Podés revocar la contratación de un envío dentro de los 10 días corridos desde que la hiciste, sin dar explicaciones y sin costo (artículo 34 de la Ley 24.240). No hace falta iniciar sesión."
      alVolver={alVolver}
    >
      <View style={{ gap: 16 }}>
        <CampoFormulario
          apilado
          label="Nombre y apellido"
          obligatorio
          value={nombre}
          onChangeText={setNombre}
          error={errores.nombre}
          autoComplete="name"
          placeholder="Ej: Laura Méndez"
        />
        <CampoFormulario
          apilado
          label="Email o teléfono"
          obligatorio
          value={contacto}
          onChangeText={setContacto}
          error={errores.contacto}
          autoCapitalize="none"
          autoComplete="email"
          ayuda="Te contactamos por acá para confirmar la devolución."
          placeholder="Ej: laura@mail.com o 11 5555-0000"
        />
        <CampoFormulario
          apilado
          label="Código del envío"
          value={codigoEnvio}
          onChangeText={setCodigoEnvio}
          error={errores.codigoEnvio}
          autoCapitalize="characters"
          ayuda="Opcional. Está en el detalle del envío y en el comprobante."
          placeholder="TRK-2026-000123"
        />
        <CampoFormulario
          apilado
          label="Comentario"
          value={detalle}
          onChangeText={setDetalle}
          multiline
          maxLength={1000}
          ayuda="Opcional."
          placeholder="Si querés, contanos algo más"
        />
        {error ? (
          <Text accessibilityRole="alert" style={tema.estilo({ color: "#FF9E9E", fontFamily: D.medio, fontSize: 15 })}>
            {error}
          </Text>
        ) : null}
        <Boton texto={enviando ? "Enviando…" : "Enviar pedido"} ocupado={enviando} onPress={() => void enviar()} />
      </View>
    </PaginaLegal>
  );
}

type Navegacion = { canGoBack: () => boolean; goBack: () => void; navigate: (ruta: string) => void };

export default function ArrepentimientoScreen({ navigation }: { navigation: Navegacion }) {
  const volver = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate("Login"));
  return <Arrepentimiento alVolver={volver} />;
}
