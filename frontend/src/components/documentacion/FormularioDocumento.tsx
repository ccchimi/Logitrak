import React, { useState } from "react";
import { Image, Platform, Pressable, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import CampoFormulario from "../CampoFormulario";
import Boton from "../Boton";
import { useTema } from "../../hooks/useTema";
import { DISENO as D, RADIOS } from "../../theme/diseno";
import { formatearCuit, soloDigitos } from "../../helpers/datosBancarios";
import {
  type BorradorDocumento,
  CONDICIONES_ARCA,
  categoriasPara,
  formatearFecha,
  normalizarPatente,
  puedeEximirVtv,
  type TipoDocumento,
} from "../../helpers/documentacionChofer";

type Props = {
  tipo: TipoDocumento;
  borrador: BorradorDocumento;
  vehiculoId?: string | null;
  anioVehiculo?: number | null;
  error?: string | null;
  deshabilitado?: boolean;
  onCambiar: (cambios: Partial<BorradorDocumento>) => void;
};

function Opciones<T extends string>({ etiqueta, opciones, valor, onElegir, deshabilitado }: {
  etiqueta: string;
  opciones: readonly { id: T; nombre: string }[];
  valor: T | "" | undefined;
  onElegir: (id: T) => void;
  deshabilitado?: boolean;
}) {
  const tema = useTema();
  return (
    <View style={{ gap: 8 }}>
      <Text style={tema.estilo({ color: D.texto, fontFamily: D.medio, fontSize: 14 })}>
        {etiqueta}<Text style={tema.estilo({ color: D.amarillo })}> *</Text>
      </Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={etiqueta} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {opciones.map((o) => {
          const elegido = o.id === valor;
          return (
            <Pressable
              key={o.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: elegido, disabled: deshabilitado }}
              aria-checked={elegido}
              disabled={deshabilitado}
              onPress={() => onElegir(o.id)}
              style={tema.estilo([
                { minHeight: 44, minWidth: 52, paddingHorizontal: 14, justifyContent: "center", alignItems: "center",
                  borderWidth: 1, borderColor: D.borde, borderRadius: RADIOS.boton, backgroundColor: D.campoOscuro },
                elegido && { borderColor: D.amarillo, backgroundColor: D.seleccion },
              ])}
            >
              <Text style={tema.estilo({ color: elegido ? D.amarillo : D.texto, fontFamily: D.medio, fontSize: 14 })}>{o.nombre}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Casilla({ texto, marcada, onCambiar, deshabilitado }: {
  texto: string; marcada: boolean; onCambiar: (v: boolean) => void; deshabilitado?: boolean;
}) {
  const tema = useTema();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={texto}
      accessibilityState={{ checked: marcada, disabled: deshabilitado }}
      aria-checked={marcada}
      disabled={deshabilitado}
      onPress={() => onCambiar(!marcada)}
      style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, minHeight: 44 }}
    >
      <View style={tema.estilo([
        { width: 24, height: 24, borderWidth: 2, borderColor: D.amarillo, borderRadius: RADIOS.contenedor,
          alignItems: "center", justifyContent: "center", marginTop: 1 },
        marcada && { backgroundColor: D.amarillo },
      ])}>
        {marcada ? <Text style={tema.estilo({ color: D.profundo, fontFamily: D.negrita, fontSize: 15, lineHeight: 19 })}>✓</Text> : null}
      </View>
      <Text style={tema.estilo({ flex: 1, color: D.texto, fontFamily: D.cuerpo, fontSize: 14, lineHeight: 21 })}>{texto}</Text>
    </Pressable>
  );
}

function SelectorFoto({ foto, onFoto, deshabilitado }: {
  foto: string | null | undefined; onFoto: (base64: string) => void; deshabilitado?: boolean;
}) {
  const tema = useTema();
  const [error, setError] = useState("");
  const elegir = async (desdeCamara: boolean) => {
    setError("");
    try {
      if (desdeCamara) {
        const permiso = await ImagePicker.requestCameraPermissionsAsync();
        if (!permiso.granted) {
          setError("Necesitamos la cámara para la foto. Habilitala en los ajustes del teléfono o elegí una foto.");
          return;
        }
      }
      const opciones: ImagePicker.ImagePickerOptions = { quality: 0.5, base64: true, mediaTypes: ["images"] };
      const r = desdeCamara ? await ImagePicker.launchCameraAsync(opciones) : await ImagePicker.launchImageLibraryAsync(opciones);
      const recurso = r.canceled ? null : r.assets?.[0];
      if (recurso?.base64) onFoto(`data:image/jpeg;base64,${recurso.base64}`);
    } catch {
      setError("No pudimos abrir la foto. Probá de nuevo.");
    }
  };
  return (
    <View style={{ gap: 10 }}>
      <Text style={tema.estilo({ color: D.texto, fontFamily: D.medio, fontSize: 14 })}>
        Foto del documento<Text style={tema.estilo({ color: D.amarillo })}> *</Text>
      </Text>
      {foto ? (
        <Image
          source={{ uri: foto }}
          accessibilityLabel="Foto del documento cargada"
          style={{ width: "100%", maxWidth: 320, aspectRatio: 1.6, borderRadius: RADIOS.tarjeta, backgroundColor: D.profundo }}
          resizeMode="cover"
        />
      ) : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {Platform.OS !== "web" && (
          <Boton secundario icono="camara" texto={foto ? "Sacar otra foto" : "Sacar foto"} disabled={deshabilitado} onPress={() => void elegir(true)} />
        )}
        <Boton secundario icono="adjuntar" texto={Platform.OS === "web" ? "Elegir archivo" : "Elegir de la galería"} disabled={deshabilitado} onPress={() => void elegir(false)} />
      </View>
      {!!error && <Text accessibilityRole="alert" style={tema.estilo({ color: tema.colores.error, fontFamily: D.cuerpo, fontSize: 13 })}>{error}</Text>}
    </View>
  );
}

/** Los campos de un documento: los datos que pide la normativa y la foto. */
export default function FormularioDocumento({ tipo, borrador: b, vehiculoId, anioVehiculo, error, deshabilitado, onCambiar }: Props) {
  const tema = useTema();
  const comun = { apilado: true, obligatorio: true, editable: !deshabilitado };
  const fecha = (clave: "vence" | "emitido", label: string, ayuda?: string) => (
    <CampoFormulario
      {...comun}
      label={label}
      placeholder="DD/MM/AAAA"
      keyboardType="number-pad"
      maxLength={10}
      value={b[clave] ?? ""}
      ayuda={ayuda}
      onChangeText={(v) => onCambiar({ [clave]: formatearFecha(v) })}
    />
  );
  const vtvExenta = tipo === "vtv" && !!b.exenta;
  const anioCargado = anioVehiculo ?? (Number(b.anio) || null);

  return (
    <View style={{ gap: 14 }}>
      {tipo === "licencia" && (
        <>
          <Opciones
            etiqueta="Categoría"
            opciones={categoriasPara(vehiculoId).map((c) => ({ id: c, nombre: c }))}
            valor={b.categoria}
            deshabilitado={deshabilitado}
            onElegir={(categoria) => onCambiar({ categoria })}
          />
          {fecha("vence", "Vencimiento")}
        </>
      )}
      {tipo === "cedula" && (
        <>
          <CampoFormulario {...comun} label="Patente" autoCapitalize="characters" placeholder="AB123CD" maxLength={9}
            value={b.patente ?? ""} onChangeText={(v) => onCambiar({ patente: normalizarPatente(v) })} />
          <CampoFormulario {...comun} label="Marca y modelo" placeholder="Renault Kangoo" maxLength={80}
            value={b.marcaModelo ?? ""} onChangeText={(v) => onCambiar({ marcaModelo: v })} />
          <CampoFormulario {...comun} label="Año" keyboardType="number-pad" placeholder="2020" maxLength={4}
            value={b.anio ?? ""} onChangeText={(v) => onCambiar({ anio: soloDigitos(v) })} />
        </>
      )}
      {tipo === "seguro" && (
        <>
          <CampoFormulario {...comun} label="Aseguradora" maxLength={80}
            value={b.aseguradora ?? ""} onChangeText={(v) => onCambiar({ aseguradora: v })} />
          <CampoFormulario {...comun} label="Número de póliza" maxLength={40}
            value={b.poliza ?? ""} onChangeText={(v) => onCambiar({ poliza: v })} />
          {fecha("vence", "Vencimiento de la cobertura")}
          <Casilla
            texto="La póliza cubre la responsabilidad civil y el uso comercial o el transporte de mercadería."
            marcada={!!b.usoComercial}
            deshabilitado={deshabilitado}
            onCambiar={(usoComercial) => onCambiar({ usoComercial })}
          />
        </>
      )}
      {tipo === "vtv" && (
        <>
          {puedeEximirVtv(anioCargado) && (
            <Casilla
              texto="Mi vehículo es nuevo y todavía no tiene que hacer la VTV o RTO."
              marcada={vtvExenta}
              deshabilitado={deshabilitado}
              onCambiar={(exenta) => onCambiar({ exenta })}
            />
          )}
          {!vtvExenta && fecha("vence", "Vencimiento de la VTV o RTO")}
        </>
      )}
      {tipo === "antecedentes" && fecha("emitido", "Fecha de emisión", "Lo emite el Registro Nacional de Reincidencia; se puede pedir en línea desde argentina.gob.ar.")}
      {tipo === "arca" && (
        <>
          <CampoFormulario {...comun} label="CUIT" keyboardType="number-pad" maxLength={13}
            value={formatearCuit(b.cuit ?? "")} onChangeText={(v) => onCambiar({ cuit: soloDigitos(v).slice(0, 11) })} />
          <Opciones
            etiqueta="Condición"
            opciones={CONDICIONES_ARCA}
            valor={b.condicion}
            deshabilitado={deshabilitado}
            onElegir={(condicion) => onCambiar({ condicion })}
          />
        </>
      )}
      {!vtvExenta && <SelectorFoto foto={b.fotoBase64} deshabilitado={deshabilitado} onFoto={(fotoBase64) => onCambiar({ fotoBase64 })} />}
      {!!error && (
        <Text accessibilityRole="alert" style={tema.estilo({ color: tema.colores.error, fontFamily: D.cuerpo, fontSize: 14 })}>{error}</Text>
      )}
    </View>
  );
}
