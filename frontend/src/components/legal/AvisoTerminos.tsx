import React, { useEffect, useState } from "react";
import { Modal, Text, View } from "react-native";
import Boton from "../Boton";
import CasillaAceptacion from "./CasillaAceptacion";
import { useTema } from "../../hooks/useTema";
import { DISENO as D } from "../../theme/diseno";
import { VERSION_LEGAL, type ClaveDocumento } from "../../constants/legal";
import { escucharUsuarioSesion, obtenerUsuarioSesion, type UsuarioSesion } from "../../services/api";
import { aceptarTerminosVigentes } from "../../services/legalService";

// Solo clientes y choferes: el equipo acepta sus condiciones por otra vía.
const ROLES = ["cliente", "chofer"];

export function faltaAceptar(usuario: UsuarioSesion | null): boolean {
  return Boolean(usuario && ROLES.includes(usuario.rol) && usuario.terminosVersion !== VERSION_LEGAL);
}

/**
 * Pide aceptar los términos vigentes a quien todavía no lo hizo: cuentas
 * creadas antes de que existieran o cuando cambia VERSION_LEGAL. Va una sola
 * vez en el navegador (no en cada pantalla) y sigue al usuario de la sesión.
 */
export default function AvisoTerminos({
  alAbrir,
  alCerrarSesion,
  leyendo = false,
}: {
  alAbrir: (documento: ClaveDocumento) => void;
  /** Para quien no quiere aceptar: sale de la cuenta. */
  alCerrarSesion: () => void;
  /** Hay un documento legal abierto: el aviso espera a que vuelva. */
  leyendo?: boolean;
}) {
  const tema = useTema();
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(() => obtenerUsuarioSesion());
  const [acepta, setAcepta] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => escucharUsuarioSesion(setUsuario), []);

  if (!faltaAceptar(usuario)) return null;

  const aceptar = async () => {
    if (!acepta || guardando) return;
    setGuardando(true);
    setError("");
    const r = await aceptarTerminosVigentes(VERSION_LEGAL);
    setGuardando(false);
    if (!r.exito) setError(r.error);
  };

  return (
    <Modal transparent animationType="fade" visible={!leyendo} onRequestClose={() => undefined}>
      <View
        style={tema.estilo({
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.65)",
          justifyContent: "center",
          padding: 16,
        })}
      >
        <View
          accessibilityViewIsModal
          style={tema.estilo({
            width: "100%",
            maxWidth: 480,
            alignSelf: "center",
            backgroundColor: D.superficie,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: D.borde,
            padding: 20,
            gap: 12,
          })}
        >
          <Text accessibilityRole="header" style={tema.estilo({ color: D.texto, fontFamily: D.titulo, fontSize: 20 })}>
            {usuario?.terminosVersion ? "Actualizamos los términos" : "Términos y privacidad"}
          </Text>
          <Text style={tema.estilo({ color: D.secundario, fontFamily: D.cuerpo, fontSize: 15, lineHeight: 22 })}>
            Para seguir usando Logitrak, leé y aceptá los términos y condiciones y la política de privacidad.
          </Text>
          <CasillaAceptacion aceptado={acepta} alCambiar={setAcepta} alAbrir={alAbrir} />
          {error ? (
            <Text accessibilityRole="alert" style={tema.estilo({ color: "#FF9E9E", fontFamily: D.medio, fontSize: 14 })}>
              {error}
            </Text>
          ) : null}
          <Boton texto="Aceptar y seguir" disabled={!acepta} ocupado={guardando} onPress={() => void aceptar()} />
          <Boton texto="Ahora no, cerrar sesión" secundario onPress={alCerrarSesion} />
        </View>
      </View>
    </Modal>
  );
}
