import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTema } from "../../hooks/useTema";
import { DISENO as D } from "../../theme/diseno";
import { NOMBRE_ROL } from "../../services/permisos";
import { historialCuenta, type OperacionCuenta } from "../../services/usuariosAdminService";

const campos: Record<string, string> = {
  nombreCompleto: "nombre", telefono: "teléfono", email: "correo", domicilio: "domicilio", vehiculoId: "vehículo",
};

function descripcion(op: OperacionCuenta) {
  switch (op.accion) {
    case "perfil": return "Editó " + op.campos.map(c => campos[c] ?? c).join(", ");
    case "rol": return op.rolAnterior && op.rolNuevo
      ? `Cambió el rol de ${NOMBRE_ROL[op.rolAnterior]} a ${NOMBRE_ROL[op.rolNuevo]}` : "Cambió el rol";
    case "contrasena_temporal": return "Generó una contraseña temporal";
    case "restablecer_2fa": return "Restableció la verificación en dos pasos";
    default: return "Actualizó la cuenta";
  }
}

export default function HistorialCuenta({ usuarioId }: { usuarioId: number }) {
  const tema = useTema();
  const [abierto, abrir] = useState(false);
  const [cargando, cargar] = useState(false);
  const [error, fallar] = useState(false);
  const [filas, guardar] = useState<OperacionCuenta[]>([]);
  const [cursor, siguiente] = useState<string | null>(null);

  async function consultar() {
    cargar(true);
    fallar(false);
    try {
      const pagina = await historialCuenta(usuarioId, cursor ?? undefined);
      guardar(prev => prev.concat(pagina.operaciones));
      siguiente(pagina.siguiente);
    } catch {
      fallar(true);
    } finally {
      cargar(false);
    }
  }

  function alternar() {
    abrir(!abierto);
    if (!abierto) void consultar();
    else {
      guardar([]);
      siguiente(null);
      fallar(false);
    }
  }

  return (
    <View style={tema.estilo(s.bloque)}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: abierto }}
        disabled={cargando} onPress={alternar} style={s.boton}>
        <Text style={tema.estilo(s.enlace)}>{abierto ? "Ocultar historial" : "Ver historial administrativo"}</Text>
      </Pressable>
      {abierto && <>
        {filas.map(op => (
          <View key={op.id} style={tema.estilo(s.fila)}>
            <Text style={tema.estilo(s.titulo)}>{descripcion(op)}</Text>
            <Text style={tema.estilo(s.detalle)}>
              {op.actorId ? "Cuenta #" + op.actorId : "Cuenta eliminada"} · {new Date(op.fecha).toLocaleString("es-AR")}
            </Text>
          </View>
        ))}
        {cargando && <Text style={tema.estilo(s.detalle)}>Cargando historial…</Text>}
        {error && <Text accessibilityRole="alert" style={tema.estilo(s.detalle)}>No se pudo cargar el historial.</Text>}
        {!cargando && !error && !filas.length && <Text style={tema.estilo(s.detalle)}>Sin operaciones registradas.</Text>}
        {!cargando && (error || cursor) && (
          <Pressable accessibilityRole="button" onPress={() => void consultar()} style={s.boton}>
            <Text style={tema.estilo(s.enlace)}>{error ? "Reintentar" : "Ver operaciones anteriores"}</Text>
          </Pressable>
        )}
      </>}
    </View>
  );
}

const s = StyleSheet.create({
  bloque: { borderTopWidth: 1, borderColor: D.borde },
  boton: { minHeight: 44, justifyContent: "center" },
  enlace: { fontFamily: D.medio, fontSize: 14, color: D.amarillo, textDecorationLine: "underline" },
  fila: { paddingVertical: 10, gap: 4, borderBottomWidth: 1, borderColor: D.borde },
  titulo: { fontFamily: D.medio, fontSize: 14, color: D.texto },
  detalle: { fontFamily: D.cuerpo, fontSize: 13, color: D.secundario },
});
