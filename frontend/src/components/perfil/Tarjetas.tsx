import { planActual, PlanUsuario } from "../PlanUsuario";
import React from "react";
import { ActivityIndicator, Text, View, type GestureResponderEvent } from "react-native";
import { useTema } from "../../hooks/useTema";
import Boton from "../Boton";
import Interruptor from "../Interruptor";
import { actualizarPreferencias } from "../../services/preferenciasService";
import { usePreferencias } from "../../hooks/usePreferencias";
import type { CampoPerfil, PerfilEditable } from "../../services/perfilService";
import type { EstadoDobleFactor } from "../../services/dobleFactorService";
import type { AccionDobleFactor } from "../DobleFactorModal";
import { contactoDelPerfil, textoDobleFactor } from "../../helpers/perfil";
import { DatoPerfil, FilaPerfil } from "./Filas";
import { s } from "./estilos";

// Tarjetas de Mi Perfil.

function Tarjeta({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  const tema = useTema();
  return (
    <View style={tema.estilo(s.card)}>
      <Text accessibilityRole="header" style={tema.estilo(s.heading)}>
        {titulo}
      </Text>
      {children}
    </View>
  );
}

interface PropsInformacion {
  perfil: PerfilEditable | null;
  nombre: string;
  usuario: string;
  rolVisible: string;
  miembroDesde: number | null;
  cargando: boolean;
  onSoporte: () => void;
  onEditar: (campo: CampoPerfil, evento: GestureResponderEvent) => void;
}

export function TarjetaInformacion({ perfil, nombre, usuario, rolVisible, miembroDesde, cargando, onSoporte, onEditar }: PropsInformacion) {
  const tema = useTema();
  const contacto = contactoDelPerfil(perfil);
  const estado = perfil ? "sinSuscripciones" : "error";
  const plan = planActual(perfil?.rol, cargando ? "cargando" : estado);
  return (
    <Tarjeta titulo="Información personal">
      <View style={[s.identity, { backgroundColor: tema.claro ? tema.colores.campo : "#353535" }]}>
        <View style={s.avatar}>
          <Text style={s.initial}>{nombre.trim().slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={s.rowText}>
          <Text style={tema.estilo(s.value)}>{nombre}</Text>
          {plan && <PlanUsuario plan={plan} perfil />}
          <Text style={tema.estilo(s.label)}>{rolVisible}{miembroDesde ? ` · Miembro desde ${miembroDesde}` : ""}</Text>
        </View>
      </View>
      {cargando && (
        <View style={s.loading}>
          <ActivityIndicator color={tema.colores.acento} />
          <Text style={tema.estilo(s.label)}>Cargando información…</Text>
        </View>
      )}
      {!cargando && perfil && (
        <>
          <DatoPerfil campo="nombreCompleto" icono="person" etiqueta="Nombre completo" valor={nombre} onEditar={onEditar} />
          <DatoPerfil campo="usuario" icono="person" etiqueta="Nombre de usuario" valor={usuario} onEditar={onEditar} />
          <DatoPerfil campo="email" icono="mail" etiqueta="Correo electrónico" valor={contacto.email} onEditar={onEditar} />
          <DatoPerfil campo="telefono" icono="phone" etiqueta="Número de teléfono" valor={contacto.telefono} onEditar={onEditar} />
          {perfil?.chofer && (
            <>
              <Text style={tema.estilo(s.step)}>Ficha de chofer</Text>
              <DatoPerfil campo="domicilio" icono="pin" etiqueta="Domicilio" valor={perfil.chofer.domicilio} onEditar={onEditar} />
              <DatoPerfil campo="vehiculoId" icono="truck" etiqueta="Vehículo" valor={perfil.chofer.vehiculoId ?? ""} onEditar={onEditar} />
              <Boton texto="Consultar a soporte" icono="help" secundario onPress={onSoporte} />
            </>
          )}
        </>
      )}
      {!cargando && !perfil && (
        <Text style={tema.estilo(s.description)}>Volvé a cargar tu perfil para editar tus datos.</Text>
      )}
    </Tarjeta>
  );
}

export function TarjetaPreferencias() {
  const tema = useTema();
  const preferencias = usePreferencias();
  return (
    <Tarjeta titulo="Preferencias">
      <FilaPerfil icono="moon" titulo="Modo claro" detalle="Apariencia de toda la aplicación">
        <Interruptor
          etiqueta="Modo claro"
          value={preferencias.tema === "claro"}
          onValueChange={(valor) => void actualizarPreferencias({ tema: valor ? "claro" : "oscuro" })}
        />
      </FilaPerfil>
      <FilaPerfil icono="notifications" titulo="Modo silencioso" detalle="Silencia los sonidos mientras usás la app">
        <Interruptor
          etiqueta="Modo silencioso"
          value={preferencias.silencioso}
          onValueChange={(valor) => void actualizarPreferencias({ silencioso: valor })}
        />
      </FilaPerfil>
      <Text style={tema.estilo(s.footnote)}>
        Los avisos visuales siguen activos. En segundo plano, el sonido depende del sistema. Estas preferencias se guardan en este dispositivo.
      </Text>
    </Tarjeta>
  );
}

interface PropsSeguridad {
  dobleFactor: EstadoDobleFactor | null;
  puedeEliminarCuenta: boolean;
  onEditar: (campo: CampoPerfil, evento: GestureResponderEvent) => void;
  onDobleFactor: (accion: AccionDobleFactor) => void;
  onSalir: () => void;
  onEliminar: () => void;
}

export function TarjetaSeguridad({ dobleFactor, puedeEliminarCuenta, onEditar, onDobleFactor, onSalir, onEliminar }: PropsSeguridad) {
  const tema = useTema();
  const df = dobleFactor?.disponible ? textoDobleFactor(dobleFactor) : null;
  return (
    <Tarjeta titulo="Seguridad y cuenta">
      <DatoPerfil campo="contrasena" icono="lock" etiqueta="Contraseña" valor="Cambiar mi contraseña" onEditar={onEditar} />
      {dobleFactor && df && (
        <FilaPerfil
          icono="lock"
          titulo="Verificación en dos pasos"
          detalle={
            <>
              <Text style={tema.estilo(s.label)}>{df.estado}</Text>
              {df.pocosCodigos && (
                <Text accessibilityRole="alert" style={tema.estilo([s.label, { color: "#FBBF24" }])}>
                  Te quedan pocos códigos de respaldo: generá nuevos.
                </Text>
              )}
            </>
          }
        />
      )}
      {df && !dobleFactor?.activado && (
        <Boton texto="Activar verificación" secundario onPress={() => onDobleFactor("activar")} />
      )}
      {df && dobleFactor?.activado && (
        <View style={s.links}>
          <Boton texto="Nuevos códigos de respaldo" secundario onPress={() => onDobleFactor("codigos")} />
          <Boton texto="Desactivar" secundario onPress={() => onDobleFactor("desactivar")} />
        </View>
      )}
      <View style={s.accountActions}>
        <Boton texto="Cerrar sesión" icono="logout" secundario onPress={onSalir} />
        {puedeEliminarCuenta && (
          <View style={tema.estilo(s.deleteAction)}>
            <Text style={tema.estilo(s.warning)}>Eliminación permanente</Text>
            <Text style={tema.estilo(s.description)}>Si eliminás tu cuenta, perderás el acceso y no podrás recuperarla.</Text>
            <Boton texto="Eliminar cuenta" icono="delete" peligro onPress={onEliminar} />
          </View>
        )}
      </View>
    </Tarjeta>
  );
}
