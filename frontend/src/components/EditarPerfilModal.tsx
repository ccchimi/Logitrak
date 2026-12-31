import React, { useEffect, useRef, useState } from "react";
import { Text } from "react-native";
import Dialogo, { Acciones } from "./perfil/Dialogo";
import { s } from "./perfil/estilos";
import {
  actualizarCampoPerfil,
  CampoPerfil,
  limitacionEdicion,
  verificarContrasenaPerfil,
} from "../services/perfilService";
import CampoFormulario from "./CampoFormulario";
import Boton from "./Boton";
import { useTema } from "../hooks/useTema";
import type { RefTextInput } from "../types/refs";
import { errorDelDato, mensajeGuardado, normalizarDato, type CampoDato } from "../helpers/perfil";

const TITULOS: Record<CampoPerfil, string> = {
  nombreCompleto: "nombre completo",
  usuario: "nombre de usuario",
  email: "correo electrónico",
  telefono: "número de teléfono",
  domicilio: "domicilio",
  vehiculoId: "vehículo",
  contrasena: "contraseña",
};

type Props = {
  campo: CampoPerfil;
  /** Valor actual, para nombre, email y teléfono. */
  valorActual?: string;
  esChofer?: boolean;
  onClose: () => void;
  onSaved: (mensaje: string) => void;
};

const ES_DATO = (campo: CampoPerfil): campo is CampoDato =>
  campo === "nombreCompleto" || campo === "email" || campo === "telefono";

export default function EditarPerfilModal({ campo, valorActual = "", esChofer = false, onClose, onSaved }: Props) {
  const tema = useTema();
  const [paso, setPaso] = useState<"verificar" | "editar">("verificar");
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [dato, setDato] = useState(valorActual);
  const esDato = ES_DATO(campo);
  const [confirmacion, setConfirmacion] = useState("");
  const [error, setError] = useState("");
  const [errorEn, setErrorEn] = useState<"actual" | "nueva" | "confirmacion">(
    "actual",
  );
  const [ocupado, setOcupado] = useState(false);
  const bloqueo = useRef(false);
  const vigente = useRef(true);
  const input = useRef<RefTextInput>(null);
  const limitacion = limitacionEdicion(campo);
  useEffect(() => {
    vigente.current = true;
    return () => {
      vigente.current = false;
    };
  }, []);
  useEffect(() => {
    if (paso !== "editar") return;
    const frame = requestAnimationFrame(() => input.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [paso]);
  const cerrar = () => {
    if (bloqueo.current && paso === "editar") return;
    setActual("");
    setNueva("");
    setConfirmacion("");
    onClose();
  };
  const enviar = async () => {
    if (bloqueo.current || limitacion) return;
    setError("");
    setErrorEn(paso === "verificar" ? "actual" : "nueva");
    if (paso === "verificar" && !actual) {
      setError("Ingresá tu contraseña actual.");
      return;
    }
    if (paso === "editar" && esDato) {
      const problema = errorDelDato(campo, dato, { esChofer });
      if (problema) {
        setError(problema);
        return;
      }
      if (normalizarDato(campo, dato) === normalizarDato(campo, valorActual)) {
        setError("Es el mismo dato que ya tenés.");
        return;
      }
    }
    if (paso === "editar" && !esDato && nueva.length < 8) {
      setError("Usá al menos 8 caracteres.");
      return;
    }
    if (paso === "editar" && !esDato && nueva === actual) {
      setError("Elegí una contraseña diferente de la actual.");
      return;
    }
    if (paso === "editar" && !esDato && nueva !== confirmacion) {
      setErrorEn("confirmacion");
      setError("Las contraseñas nuevas no coinciden.");
      return;
    }
    bloqueo.current = true;
    setOcupado(true);
    try {
      const respuesta =
        paso === "verificar"
          ? await verificarContrasenaPerfil(actual)
          : await actualizarCampoPerfil(campo, esDato ? normalizarDato(campo, dato) : nueva, actual);
      if (!vigente.current) return;
      if (!respuesta.exito) {
        setError(respuesta.error ?? "No pudimos completar la operación.");
        return;
      }
      if (paso === "verificar") {
        setPaso("editar");
      } else {
        setActual("");
        setNueva("");
        setConfirmacion("");
        if ("pendiente" in respuesta && respuesta.pendiente) {
          onSaved("Revisá el nuevo correo. Confirmá el enlace con tu contraseña dentro de 15 minutos. Hasta entonces, tu perfil sigue igual.");
        } else {
          onSaved(esDato ? mensajeGuardado(campo, dato) : "Tu contraseña se actualizó. Cerramos la sesión en tus otros dispositivos.");
        }
        onClose();
      }
    } catch {
      if (vigente.current)
        setError("No pudimos conectar con el servidor. Intentá nuevamente.");
    } finally {
      bloqueo.current = false;
      if (vigente.current) setOcupado(false);
    }
  };
  const verificar = paso === "verificar";
  return (
    <Dialogo titulo={`Cambiar ${TITULOS[campo]}`} icono={verificar ? "lock" : "edit"}
      etapa={limitacion ? undefined : verificar ? "1 de 2 · Verificá tu identidad" : "2 de 2 · Identidad verificada"}
      ocupado={ocupado && !verificar} onCerrar={cerrar}>
      {limitacion ? (
        <>
          <Text style={tema.estilo(s.description)}>{limitacion}</Text>
          <Boton texto="Cerrar" secundario onPress={cerrar} />
        </>
      ) : (
        <>
          <Text style={tema.estilo(s.description)}>
            {verificar ? "Ingresá tu contraseña actual para continuar. Volveremos a comprobarla al guardar."
              : esDato ? instruccionesDato(campo, esChofer)
              : "Usá al menos 8 caracteres. Al guardar, se cerrarán tus otras sesiones."}
          </Text>
          {verificar ? (
            <CampoFormulario
              ref={input}
              label="Contraseña actual"
              value={actual}
              onChangeText={v => { setActual(v); setError(""); }}
              revelarClave
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              error={error}
              editable={!ocupado}
              returnKeyType="go"
              onSubmitEditing={() => void enviar()}
            />
          ) : esDato ? (
            <CampoFormulario
              ref={input}
              label={campo === "nombreCompleto" ? "Nombre completo" : campo === "email" ? "Email" : "Teléfono"}
              apilado
              value={dato}
              onChangeText={v => { setDato(v); setError(""); }}
              autoCapitalize={campo === "nombreCompleto" ? "words" : "none"}
              autoCorrect={false}
              keyboardType={campo === "email" ? "email-address" : campo === "telefono" ? "phone-pad" : "default"}
              autoComplete={campo === "email" ? "email" : campo === "telefono" ? "tel" : "name"}
              maxLength={campo === "telefono" ? 30 : 120}
              error={error}
              editable={!ocupado}
              returnKeyType="go"
              onSubmitEditing={() => void enviar()}
            />
          ) : (
            <>
              <CampoFormulario
                ref={input}
                label="Nueva contraseña"
                value={nueva}
                onChangeText={v => { setNueva(v); setError(""); }}
                revelarClave
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                error={errorEn === "nueva" ? error : undefined}
                editable={!ocupado}
              />
              <CampoFormulario
                label="Confirmar nueva contraseña"
                value={confirmacion}
                onChangeText={v => { setConfirmacion(v); setError(""); }}
                revelarClave
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                error={errorEn === "confirmacion" ? error : undefined}
                editable={!ocupado}
                returnKeyType="go"
                onSubmitEditing={() => void enviar()}
              />
            </>
          )}
          <Acciones texto={verificar ? "Verificar contraseña" : esDato ? "Guardar" : "Guardar contraseña"}
            ocupado={ocupado} onCerrar={cerrar} onConfirmar={enviar} />
        </>
      )}
    </Dialogo>
  );
}

function instruccionesDato(campo: CampoDato, esChofer: boolean) {
  if (campo === "nombreCompleto") return "Escribí tu nombre como querés que figure en tus envíos.";
  const texto = campo === "email" ? "Ingresá tu correo electrónico." : "Ingresá tu teléfono con código de área.";
  return texto + (esChofer ? " Este dato es obligatorio para choferes." : " Si dejás el campo vacío, se borrará este dato.");
}
