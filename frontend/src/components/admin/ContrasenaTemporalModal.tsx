import Dialogo from "../Dialogo";
import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useTema } from "../../hooks/useTema";
import { DISENO as D, RADIOS } from "../../theme/diseno";
import { generarContrasenaTemporal, type UsuarioAdmin } from "../../services/usuariosAdminService";
import { fechaHoraAdmin } from "../../helpers/panelAdmin";

interface Props {
  usuario: UsuarioAdmin | null;
  onCerrar: () => void;
}

// Recuperación de cuenta a cargo del equipo. Primero se confirma que la
// identidad se verificó por el contacto del pedido; después se muestra la
// contraseña temporal una sola vez.
export default function ContrasenaTemporalModal({ usuario, onCerrar }: Props) {
  const tema = useTema();
  const enviando = React.useRef(false);
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{ contrasena: string; venceEn: string; mensaje: string } | null>(null);

  const generar = async () => {
    if (!usuario || generando) return;
    if (enviando.current) return;
    enviando.current = true;
    setGenerando(true);
    setError(null);
    const r = await generarContrasenaTemporal(usuario.id).catch(() => ({
      exito: false as const, error: "No pudimos confirmar el cambio. Revisá la cuenta antes de reintentar.",
    }));
    enviando.current = false;
    setGenerando(false);
    if (r.exito) setResultado({ contrasena: r.contrasenaTemporal, venceEn: r.venceEn, mensaje: r.mensaje });
    else setError(r.error);
  };

  return (
    <Dialogo visible={!!usuario} titulo="Contraseña temporal" ancho={460} ocupado={generando}
      alCerrar={() => { if (!enviando.current) onCerrar(); }}>
      <Text accessibilityRole="header" style={tema.estilo(s.titulo)}>
        Contraseña temporal para {usuario?.nombreCompleto}
      </Text>
      {resultado ? (
        <>
          <Text style={tema.estilo(s.texto)}>{resultado.mensaje}</Text>
          <Text
            selectable
            accessibilityLabel={`Contraseña temporal ${resultado.contrasena.split("").join(" ")}`}
            style={tema.estilo(s.contrasena)}
          >
            {resultado.contrasena}
          </Text>
          <Text style={tema.estilo(s.texto)}>
            Vence el {fechaHoraAdmin(resultado.venceEn)}. No se vuelve a mostrar: si se pierde, generá otra.
          </Text>
          <Pressable disabled={generando} onPress={onCerrar} accessibilityRole="button" style={tema.estilo(s.principal)}>
            <Text style={tema.estilo(s.principalTexto)}>Listo, ya la pasé</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={tema.estilo(s.texto)}>
            @{usuario?.usuario}. Antes de generarla, verificá por el contacto que dejó en el pedido de soporte que la
            cuenta es de quien la pide (por ejemplo, con datos de sus envíos). Se cierran sus sesiones y la
            contraseña actual deja de servir.
          </Text>
          {error && <Text accessibilityRole="alert" style={tema.estilo(s.error)}>{error}</Text>}
          <View style={tema.estilo(s.acciones)}>
            <Pressable disabled={generando} onPress={onCerrar} accessibilityRole="button" style={tema.estilo(s.secundario)}>
              <Text style={tema.estilo(s.secundarioTexto)}>Cancelar</Text>
            </Pressable>
            <Pressable
              onPress={() => void generar()}
              disabled={generando}
              accessibilityRole="button"
              style={tema.estilo([s.principal, { flexGrow: 1, flexBasis: 180 }, generando && { opacity: 0.45 }])}
            >
              {generando ? (
                <ActivityIndicator color={tema.color("#1D2321")} />
              ) : (
                <Text style={tema.estilo(s.principalTexto)}>Ya la verifiqué, generar</Text>
              )}
            </Pressable>
          </View>
        </>
      )}
    </Dialogo>
  );
}

const s = StyleSheet.create({
  titulo: { fontFamily: D.titulo, fontSize: 18, color: D.texto },
  texto: { fontFamily: D.cuerpo, fontSize: 13, lineHeight: 19, color: D.secundario },
  contrasena: {
    fontFamily: "Poppins_700Bold",
    fontSize: 26,
    letterSpacing: 2,
    color: D.amarillo,
    textAlign: "center",
    paddingVertical: 12,
    borderRadius: RADIOS.input,
    borderWidth: 1,
    borderColor: D.borde,
  },
  error: { fontFamily: D.cuerpo, fontSize: 13, color: "#FF8A80" },
  acciones: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 6 },
  secundario: { flexGrow: 1, flexBasis: 140, minHeight: 48, borderRadius: RADIOS.boton, borderWidth: 1, borderColor: D.borde, alignItems: "center", justifyContent: "center" },
  secundarioTexto: { fontFamily: D.medio, color: D.texto },
  principal: { minHeight: 48, borderRadius: RADIOS.boton, backgroundColor: D.amarillo, alignItems: "center", justifyContent: "center", paddingHorizontal: 14 },
  principalTexto: { textAlign: "center", fontFamily: D.titulo, color: "#1D2321" },
});
