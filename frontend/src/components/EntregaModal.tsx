import { useTema } from "../hooks/useTema";
import React, { useEffect, useRef, useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { DISENO as D, RADIOS } from "../theme/diseno";
import Dialogo from "./Dialogo";
import Boton from "./Boton";
import Icono from "./Icono";
import { completarAsignacion } from "../services/asignacionesService";

interface Props {
  visible: boolean;
  asignacionCodigo: string | null;
  onCerrar: () => void;
  onEntregado: () => void;
}

export default function EntregaModal({ visible, asignacionCodigo, onCerrar, onEntregado }: Props) {
  const tema = useTema();
  const [pin, setPin] = useState("");
  const [foto, setFoto] = useState<{ uri: string; base64: string } | null>(null);
  const pendiente = useRef(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bloqueado, setBloqueado] = useState(false);

  useEffect(() => {
    if (!visible) {
      setPin("");
      setFoto(null);
      setError(null);
      setBloqueado(false);
    }
  }, [visible]);

  const sacarFoto = async (desdeGaleria = false) => {
    setError(null);
    try {
      if (!desdeGaleria && Platform.OS !== "web") {
        const permiso = await ImagePicker.requestCameraPermissionsAsync();
        if (!permiso.granted) {
          setError("Necesitamos la cámara para la foto de comprobante. Habilitala en los ajustes del teléfono.");
          return;
        }
      }
      const opciones: ImagePicker.ImagePickerOptions = { quality: 0.5, base64: true, mediaTypes: ["images"] };
      const r = desdeGaleria
        ? await ImagePicker.launchImageLibraryAsync(opciones)
        : await ImagePicker.launchCameraAsync(opciones);
      const recurso = r.canceled ? null : r.assets?.[0];
      if (recurso?.base64) setFoto({ uri: recurso.uri, base64: recurso.base64 });
    } catch {
      setError("No pudimos abrir la cámara. Probá elegir la foto de la galería.");
    }
  };

  const listo = !!asignacionCodigo && pin.length === 4 && !!foto && !enviando && !bloqueado;
  const confirmar = async () => {
    if (!listo || pendiente.current || !asignacionCodigo || !foto) return;
    pendiente.current = true;
    setEnviando(true);
    setError(null);
    try {
      const r = await completarAsignacion(asignacionCodigo, { pin, foto: foto.base64 });
      if (!r.exito) {
        setError(r.error);
        if (r.codigo === "pin_bloqueado") setBloqueado(true);
        if (r.codigo === "pin_incorrecto") setPin("");
        return;
      }
    } catch {
      setError("No pudimos confirmar la entrega. Revisá el estado del envío antes de reintentar.");
      return;
    } finally {
      pendiente.current = false;
      setEnviando(false);
    }
    onEntregado();
  };

  return (
    <Dialogo titulo="Cerrar la entrega" visible={visible} ocupado={enviando} alCerrar={onCerrar}>
      <Text accessibilityRole="header" style={tema.estilo(s.titulo)}>Cerrar la entrega</Text>
      <Text style={tema.estilo(s.texto)}>
        Pedile a quien recibe el PIN de 4 dígitos y sacale una foto al paquete entregado.
      </Text>

      <Text style={tema.estilo(s.etiqueta)}>PIN del receptor</Text>
      <TextInput
        value={pin}
        onChangeText={(t) => setPin(t.replace(/\D/g, "").slice(0, 4))}
        keyboardType="number-pad"
        maxLength={4}
        editable={!bloqueado && !enviando}
        placeholder="••••"
        placeholderTextColor={tema.claro ? tema.colores.secundario : "#DFE6E1"}
        accessibilityLabel="PIN de entrega de 4 dígitos"
        style={[s.pin, { backgroundColor: tema.colores.campo, color: tema.colores.texto }]}
      />

      <Text style={tema.estilo(s.etiqueta)}>Foto de comprobante</Text>
      {foto ? (
        <View style={tema.estilo(s.previa)}>
          <Image source={{ uri: foto.uri }} style={s.imagen} resizeMode="cover" accessibilityLabel="Foto de comprobante" />
          <Pressable disabled={enviando || bloqueado} onPress={() => void sacarFoto()} accessibilityRole="button" style={tema.estilo(s.linkBoton)}>
            <Text style={tema.estilo(s.link)}>Sacar otra</Text>
          </Pressable>
        </View>
      ) : (
        <View style={tema.estilo({ gap: 8 })}>
          <Pressable disabled={enviando || bloqueado} onPress={() => void sacarFoto()} accessibilityRole="button" accessibilityLabel="Sacar foto" style={tema.estilo(s.botonFoto)}>
            <Icono nombre="camara" size={22} color={tema.color(D.amarillo)} />
            <Text style={tema.estilo(s.botonFotoTexto)}>Sacar foto</Text>
          </Pressable>
          <Pressable disabled={enviando || bloqueado} onPress={() => void sacarFoto(true)} accessibilityRole="button" style={tema.estilo(s.linkBoton)}>
            <Text style={tema.estilo(s.link)}>Elegir de la galería</Text>
          </Pressable>
        </View>
      )}

      {error && <Text accessibilityRole="alert" style={tema.estilo(s.error)} accessibilityLiveRegion="polite">{error}</Text>}

      <Boton texto="Volver" secundario disabled={enviando} onPress={onCerrar} />
      <Boton texto="Confirmar entrega" ocupado={enviando} disabled={!listo} onPress={confirmar} />
    </Dialogo>
  );
}

const s = StyleSheet.create({
  titulo: { fontFamily: D.titulo, fontSize: 19, color: D.texto },
  texto: { fontFamily: D.cuerpo, fontSize: 14, lineHeight: 20, color: D.secundario },
  etiqueta: { fontFamily: D.medio, fontSize: 13, color: D.texto, marginTop: 6 },
  pin: {
    fontFamily: D.negrita,
    fontSize: 30,
    letterSpacing: 14,
    textAlign: "center",
    borderRadius: RADIOS.input,
    paddingVertical: 10,
  },
  botonFoto: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minHeight: 52,
    borderRadius: RADIOS.boton,
    borderWidth: 1,
    borderColor: D.amarillo,
  },
  botonFotoTexto: { fontFamily: D.medio, fontSize: 15, color: D.amarillo },
  previa: { gap: 6, alignItems: "flex-start" },
  imagen: { width: "100%", height: 180, borderRadius: RADIOS.imagen },
  linkBoton: { minHeight: 44, justifyContent: "center" },
  link: { fontFamily: D.medio, fontSize: 13, color: D.amarillo },
  error: { fontFamily: D.cuerpo, fontSize: 13, color: "#FF8A80", lineHeight: 18 },
});
