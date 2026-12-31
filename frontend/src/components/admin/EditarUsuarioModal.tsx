import HistorialCuenta from "./HistorialCuenta";
import CampoFormulario from "../CampoFormulario";
import Dialogo from "../Dialogo";
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useTema } from "../../hooks/useTema";
import { DISENO as D, RADIOS } from "../../theme/diseno";
import { NOMBRE_ROL, puede } from "../../services/permisos";
import { obtenerUsuarioSesion } from "../../services/authService";
import { restablecerDobleFactor } from "../../services/dobleFactorService";
import { editarPerfilUsuario, obtenerPerfilUsuario, type UsuarioAdmin } from "../../services/usuariosAdminService";
import { listarVehiculos, type VehiculoFlota } from "../../services/vehiculosService";
import {
  cambiosDelFormulario,
  errorDelFormulario,
  formularioDesde,
  type FormularioPerfilAdmin,
  type PerfilAdmin,
} from "../../helpers/perfilesAdmin";

interface Props {
  usuario: UsuarioAdmin | null;
  puedeCambiarRol: boolean;
  onCerrar: () => void;
  onGuardado: (mensaje: string) => void;
  onCambiarRol: (usuario: UsuarioAdmin) => void;
}

function Campo({
  etiqueta,
  valor,
  onChange,
  deshabilitado,
  ...extra
}: {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  deshabilitado?: boolean;
  keyboardType?: "default" | "email-address" | "phone-pad";
  autoCapitalize?: "none" | "words" | "sentences";
  maxLength?: number;
}) {
  return (
    <CampoFormulario apilado label={etiqueta} value={valor} onChangeText={onChange}
      editable={!deshabilitado} {...extra} />
  );
}

export default function EditarUsuarioModal({ usuario, puedeCambiarRol, onCerrar, onGuardado, onCambiarRol }: Props) {
  const tema = useTema();
  const enviando = useRef(false);
  const mostrado = usuario;
  const [perfil, setPerfil] = useState<PerfilAdmin | null>(null);
  const [form, setForm] = useState<FormularioPerfilAdmin | null>(null);
  const [vehiculos, setVehiculos] = useState<VehiculoFlota[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  // Restablecer el 2FA de alguien del equipo: un toque para confirmar y otro para hacerlo.
  const [confirmar2fa, setConfirmar2fa] = useState(false);
  const [restableciendo, setRestableciendo] = useState(false);

  useEffect(() => {
    if (!usuario) return;
    let vigente = true;
    void obtenerPerfilUsuario(usuario.id).then(async (r) => {
      if (!vigente) return;
      if (!r.exito) {
        setError(r.error);
        return;
      }
      setPerfil(r.perfil);
      setForm(formularioDesde(r.perfil));
      if (r.perfil.chofer) {
        const lista = await listarVehiculos();
        if (vigente) setVehiculos(lista);
      }
    });
    return () => {
      vigente = false;
    };
  }, [usuario]);

  const cambios = perfil && form ? cambiosDelFormulario(perfil, form) : {};
  const hayCambios = Object.keys(cambios).length > 0;
  const cambiar = (campo: keyof FormularioPerfilAdmin) => (valor: string) =>
    setForm((f) => (f ? { ...f, [campo]: valor } : f));

  const guardar = async () => {
    if (!usuario || !hayCambios || guardando) return;
    const invalido = errorDelFormulario(cambios);
    if (invalido) {
      setError(invalido);
      return;
    }
    if (enviando.current) return;
    enviando.current = true;
    setGuardando(true);
    setError(null);
    const r = await editarPerfilUsuario(usuario.id, cambios).catch(() => ({
      exito: false as const, error: "No pudimos confirmar el cambio. Revisá la cuenta antes de reintentar.",
    }));
    enviando.current = false;
    setGuardando(false);
    if (r.exito) onGuardado(r.sinCambios ? "No había nada para cambiar." : `Guardamos los datos de ${r.perfil.nombreCompleto}. Le avisamos por notificación.`);
    else setError(r.error);
  };

  const puedeRestablecer2fa =
    !!perfil?.dobleFactor && puede("usuarios.editar") && perfil.id !== obtenerUsuarioSesion()?.id;
  const restablecer2fa = async () => {
    if (!perfil || restableciendo) return;
    if (!confirmar2fa) {
      setConfirmar2fa(true);
      return;
    }
    if (enviando.current) return;
    enviando.current = true;
    setRestableciendo(true);
    setError(null);
    const r = await restablecerDobleFactor(perfil.id).catch(() => ({
      exito: false as const, error: "No pudimos confirmar el cambio. Revisá la cuenta antes de reintentar.",
    }));
    enviando.current = false;
    setRestableciendo(false);
    setConfirmar2fa(false);
    if (r.exito) {
      setPerfil({ ...perfil, dobleFactor: false });
      onGuardado(`Restablecimos la verificación en dos pasos de ${perfil.nombreCompleto}. Puede ingresar solo con la contraseña y volver a activarla.`);
    } else setError(r.error);
  };

  return (
    <Dialogo visible={!!usuario} titulo="Editar datos de usuario" ancho={520} ocupado={guardando || restableciendo}
      alCerrar={() => { if (!enviando.current) onCerrar(); }}>
      <Text style={tema.estilo(s.titulo)} accessibilityRole="header">
        Datos de {mostrado?.nombreCompleto}
      </Text>
      <Text style={tema.estilo(s.texto)}>
        @{mostrado?.usuario} · {mostrado ? NOMBRE_ROL[mostrado.rol] : ""}. El usuario, la contraseña y el DNI no se
        editan desde acá. Al guardar, le avisamos qué datos cambiaste.
      </Text>

      {!form ? (
        error ? (
          <Text accessibilityRole="alert" style={tema.estilo(s.error)}>{error}</Text>
        ) : (
          <ActivityIndicator color={tema.color(D.amarillo)} />
        )
      ) : (
        <>
          <Campo
            etiqueta="Nombre completo"
            valor={form.nombreCompleto}
            onChange={cambiar("nombreCompleto")}
            autoCapitalize="words"
            maxLength={120}
            deshabilitado={guardando}
          />
          {perfil?.chofer ? (
            <>
              <Text style={tema.estilo(s.subtitulo)}>
                Ficha de chofer {perfil.chofer.codigo} · DNI {perfil.chofer.dni}
              </Text>
              <Campo
                etiqueta="Email"
                valor={form.email}
                onChange={cambiar("email")}
                keyboardType="email-address"
                autoCapitalize="none"
                maxLength={120}
                deshabilitado={guardando}
              />
              <Campo
                etiqueta="Teléfono"
                valor={form.telefono}
                onChange={cambiar("telefono")}
                keyboardType="phone-pad"
                maxLength={30}
                deshabilitado={guardando}
              />
              <Campo
                etiqueta="Domicilio"
                valor={form.domicilio}
                onChange={cambiar("domicilio")}
                maxLength={200}
                deshabilitado={guardando}
              />
              <Text style={tema.estilo(s.etiqueta)}>Vehículo</Text>
              <View accessibilityRole="radiogroup" accessibilityLabel="Vehículo del chofer" style={tema.estilo(s.vehiculos)}>
                {vehiculos.map((v) => {
                  const activo = form.vehiculoId === v.id;
                  return (
                    <Pressable
                      key={v.id}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: activo, disabled: guardando }}
                      aria-checked={activo}
                      disabled={guardando}
                      onPress={() => cambiar("vehiculoId")(v.id)}
                      style={tema.estilo([s.vehiculo, activo && s.vehiculoActivo])}
                    >
                      <Text style={tema.estilo([s.vehiculoTexto, activo && { color: D.amarillo }])}>{v.nombre}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : null}
          {error ? <Text accessibilityRole="alert" style={tema.estilo(s.error)}>{error}</Text> : null}
        </>
      )}

      {perfil && (perfil.rol === "admin" || perfil.rol === "soporte") ? (
        <Text style={tema.estilo(s.texto)}>
          Verificación en dos pasos: {perfil.dobleFactor ? "activada" : "desactivada"}.
        </Text>
      ) : null}
      {perfil && perfil.id === usuario?.id && puede("usuarios.ver_auditoria") && (
        <HistorialCuenta key={perfil.id} usuarioId={perfil.id} />
      )}
      {puedeRestablecer2fa ? (
        <Pressable
          onPress={() => void restablecer2fa()}
          disabled={restableciendo || guardando}
          accessibilityRole="button"
          accessibilityHint="Para quien perdió el teléfono y los códigos de respaldo"
          style={tema.estilo(s.enlace)}
        >
          <Text style={tema.estilo([s.enlaceTexto, confirmar2fa && { color: "#FF6B6B" }])}>
            {restableciendo
              ? "Restableciendo…"
              : confirmar2fa
                ? "Tocá de nuevo para confirmar: va a poder entrar solo con la contraseña"
                : "Restablecer la verificación en dos pasos"}
          </Text>
        </Pressable>
      ) : null}

      {usuario && puedeCambiarRol ? (
        <Pressable
          disabled={guardando || restableciendo} onPress={() => onCambiarRol(usuario)}
          accessibilityRole="button"
          style={tema.estilo(s.enlace)}
        >
          <Text style={tema.estilo(s.enlaceTexto)}>Cambiar el rol de esta cuenta</Text>
        </Pressable>
      ) : null}

      <View style={tema.estilo(s.acciones)}>
        <Pressable disabled={guardando || restableciendo} onPress={onCerrar} accessibilityRole="button" style={tema.estilo(s.cancelar)}>
          <Text style={tema.estilo(s.cancelarTexto)}>Cancelar</Text>
        </Pressable>
        <Pressable
          onPress={() => void guardar()}
          disabled={guardando || restableciendo || !hayCambios}
          accessibilityRole="button"
          accessibilityState={{ disabled: guardando || restableciendo || !hayCambios }}
          style={tema.estilo([s.guardar, (guardando || restableciendo || !hayCambios) && { opacity: 0.45 }])}
        >
          {guardando ? (
            <ActivityIndicator color={tema.color("#1D2321")} />
          ) : (
            <Text style={tema.estilo(s.guardarTexto)}>Guardar cambios</Text>
          )}
        </Pressable>
      </View>
    </Dialogo>
  );
}

const s = StyleSheet.create({
  titulo: { fontFamily: D.titulo, fontSize: 18, color: D.texto },
  subtitulo: { fontFamily: D.medio, fontSize: 13.5, color: D.texto, marginTop: 6 },
  texto: { fontFamily: D.cuerpo, fontSize: 13, lineHeight: 19, color: D.secundario },
  etiqueta: { fontFamily: D.medio, fontSize: 12.5, color: D.secundario },
  vehiculos: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  vehiculo: { minHeight: 44, justifyContent: "center", paddingVertical: 9, paddingHorizontal: 14, borderRadius: RADIOS.navegacion, borderWidth: 1, borderColor: D.borde },
  vehiculoActivo: { borderColor: D.amarillo, backgroundColor: "#2F2E1F" },
  vehiculoTexto: { fontFamily: D.medio, fontSize: 13, color: D.texto },
  error: { fontFamily: D.cuerpo, fontSize: 13, color: "#FF8A80" },
  enlace: { minHeight: 44, justifyContent: "center", paddingVertical: 6 },
  enlaceTexto: { fontFamily: D.medio, fontSize: 13, color: D.amarillo, textDecorationLine: "underline" },
  acciones: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 6 },
  cancelar: { flexGrow: 1, flexBasis: 140, minHeight: 48, borderRadius: RADIOS.boton, borderWidth: 1, borderColor: D.borde, alignItems: "center", justifyContent: "center" },
  cancelarTexto: { fontFamily: D.medio, color: D.texto },
  guardar: { flexGrow: 1, flexBasis: 140, minHeight: 48, borderRadius: RADIOS.boton, backgroundColor: D.amarillo, alignItems: "center", justifyContent: "center" },
  guardarTexto: { fontFamily: D.titulo, color: "#1D2321" },
});
