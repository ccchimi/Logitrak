import Dialogo from "../Dialogo";
import { useTema } from "../../hooks/useTema";
import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { DISENO as D, FORMA, RADIOS } from "../../theme/diseno";
import { cambiarRolUsuario, type UsuarioAdmin } from "../../services/usuariosAdminService";
import { NOMBRE_ROL } from "../../services/permisos";

const OPCIONES = [
  { rol: "cliente", detalle: "Cotiza, paga y sigue sus envíos." },
  { rol: "soporte", detalle: "Atiende consultas y ve la operación. No reembolsa ni cambia roles." },
  { rol: "admin", detalle: "Acceso total: reembolsos, roles, documentos y mantenimiento." },
] as const;

interface Props {
  usuario: UsuarioAdmin | null;
  onCerrar: () => void;
  onCambiado: () => void;
}

export default function CambiarRolModal({ usuario, onCerrar, onCambiado }: Props) {
  const tema = useTema();
  const enviando = React.useRef(false);
  const [elegido, setElegido] = useState<string | null>(usuario?.rol ?? null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const guardar = async () => {
    if (!usuario || !elegido || elegido === usuario.rol) return;
    if (enviando.current) return;
    enviando.current = true;
    setGuardando(true);
    setError(null);
    const r = await cambiarRolUsuario(usuario.id, elegido as "cliente" | "soporte" | "admin").catch(() => ({
      exito: false as const, error: "No pudimos confirmar el cambio. Revisá la cuenta antes de reintentar.",
    }));
    enviando.current = false;
    setGuardando(false);
    if (r.exito) onCambiado();
    else setError(r.error);
  };

  return (
    <Dialogo visible={!!usuario} titulo="Cambiar rol" ancho={460} ocupado={guardando}
      alCerrar={() => { if (!enviando.current) onCerrar(); }}>
      <Text accessibilityRole="header" style={tema.estilo(s.titulo)}>Rol de {usuario?.nombreCompleto}</Text>
      <Text style={tema.estilo(s.texto)}>
        @{usuario?.usuario} · hoy es {usuario ? NOMBRE_ROL[usuario.rol] : ""}. Al cambiarlo, se cierran sus sesiones y vuelve a entrar con el rol nuevo.
      </Text>
      {OPCIONES.map((o) => {
        const activo = elegido === o.rol;
        return (
          <Pressable
            key={o.rol}
            disabled={guardando} onPress={() => setElegido(o.rol)}
            accessibilityRole="radio"
            accessibilityState={{ checked: activo, disabled: guardando }}
            style={tema.estilo([s.opcion, activo && s.opcionActiva])}
          >
            <View style={tema.estilo([s.radio, activo && s.radioActivo])} />
            <View style={tema.estilo({ flex: 1 })}>
              <Text style={tema.estilo(s.opcionTitulo)}>{NOMBRE_ROL[o.rol]}</Text>
              <Text style={tema.estilo(s.opcionDetalle)}>{o.detalle}</Text>
            </View>
          </Pressable>
        );
      })}
      {error && <Text accessibilityRole="alert" style={tema.estilo(s.error)}>{error}</Text>}
      <View style={tema.estilo(s.acciones)}>
        <Pressable disabled={guardando} onPress={onCerrar} accessibilityRole="button" style={tema.estilo(s.cancelar)}>
          <Text style={tema.estilo(s.cancelarTexto)}>Cancelar</Text>
        </Pressable>
        <Pressable
          onPress={() => void guardar()}
          disabled={guardando || elegido === usuario?.rol}
          accessibilityRole="button"
          style={tema.estilo([s.guardar, (guardando || elegido === usuario?.rol) && { opacity: 0.45 }])}
        >
          {guardando ? <ActivityIndicator color={tema.color("#1D2321")} /> : <Text style={tema.estilo(s.guardarTexto)}>Guardar</Text>}
        </Pressable>
      </View>
    </Dialogo>
  );
}

const s = StyleSheet.create({
  titulo: { fontFamily: D.titulo, fontSize: 18, color: D.texto },
  texto: { fontFamily: D.cuerpo, fontSize: 13, lineHeight: 19, color: D.secundario, marginBottom: 4 },
  opcion: { flexDirection: "row", gap: 12, alignItems: "center", padding: 12, borderRadius: RADIOS.navegacion, borderWidth: 1, borderColor: D.borde },
  opcionActiva: { borderColor: D.amarillo, backgroundColor: "#2F2E1F" },
  radio: { width: 18, height: 18, borderRadius: FORMA.selector, borderWidth: 2, borderColor: D.secundario },
  radioActivo: { borderColor: D.amarillo, backgroundColor: D.amarillo },
  opcionTitulo: { fontFamily: D.medio, fontSize: 14, color: D.texto },
  opcionDetalle: { fontFamily: D.cuerpo, fontSize: 12, color: D.secundario, marginTop: 2 },
  error: { fontFamily: D.cuerpo, fontSize: 13, color: "#FF8A80" },
  acciones: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 6 },
  cancelar: { flexGrow: 1, flexBasis: 140, minHeight: 48, borderRadius: RADIOS.boton, borderWidth: 1, borderColor: D.borde, alignItems: "center", justifyContent: "center" },
  cancelarTexto: { fontFamily: D.medio, color: D.texto },
  guardar: { flexGrow: 1, flexBasis: 140, minHeight: 48, borderRadius: RADIOS.boton, backgroundColor: D.amarillo, alignItems: "center", justifyContent: "center" },
  guardarTexto: { fontFamily: D.titulo, color: "#1D2321" },
});
