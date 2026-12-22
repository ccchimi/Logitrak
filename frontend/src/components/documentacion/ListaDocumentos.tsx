import React from "react";
import { Pressable, Text, View } from "react-native";
import Icono from "../Icono";
import FormularioDocumento from "./FormularioDocumento";
import { useTema } from "../../hooks/useTema";
import { DISENO as D, RADIOS } from "../../theme/diseno";
import {
  type BorradorDocumento,
  DOCUMENTOS,
  TIPOS_DOCUMENTO,
  type TipoDocumento,
} from "../../helpers/documentacionChofer";

export type Borradores = Partial<Record<TipoDocumento, BorradorDocumento>>;

type Props = {
  borradores: Borradores;
  abierto: TipoDocumento | null;
  vehiculoId?: string | null;
  anioVehiculo?: number | null;
  errores?: Partial<Record<TipoDocumento, string | null>>;
  /** Texto de estado a la derecha de cada documento (por ejemplo, "Listo" o "Vence el 01/02/2027"). */
  estado: (tipo: TipoDocumento) => { texto: string; color: string; listo: boolean };
  deshabilitado?: boolean;
  /** Contenido extra debajo del formulario abierto (por ejemplo, el botón Guardar). */
  pie?: (tipo: TipoDocumento) => React.ReactNode;
  onAbrir: (tipo: TipoDocumento | null) => void;
  onCambiar: (tipo: TipoDocumento, cambios: Partial<BorradorDocumento>) => void;
};

/** Los seis documentos que pide Logitrak, como acordeón: se completa uno por vez. */
export default function ListaDocumentos({
  borradores, abierto, vehiculoId, anioVehiculo, errores = {}, estado, deshabilitado, pie, onAbrir, onCambiar,
}: Props) {
  const tema = useTema();
  return (
    <View style={{ gap: 10 }}>
      {TIPOS_DOCUMENTO.map((tipo) => {
        const e = estado(tipo);
        const expandido = abierto === tipo;
        return (
          <View
            key={tipo}
            style={tema.estilo([
              { borderWidth: 1, borderColor: D.borde, borderRadius: RADIOS.tarjeta, backgroundColor: D.superficie },
              expandido && { borderColor: D.amarillo },
            ])}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${DOCUMENTOS[tipo].nombre}: ${e.texto}`}
              accessibilityState={{ expanded: expandido }}
              aria-expanded={expandido}
              onPress={() => onAbrir(expandido ? null : tipo)}
              style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14, minHeight: 56 }}
            >
              <View style={tema.estilo([
                { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: D.borde },
                e.listo && { backgroundColor: D.amarillo, borderColor: D.amarillo },
              ])}>
                <Icono nombre={e.listo ? "check" : "card"} size={16} color={tema.color(e.listo ? D.fondo : D.secundario)} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={tema.estilo({ color: D.texto, fontFamily: D.titulo, fontSize: 15 })}>{DOCUMENTOS[tipo].nombre}</Text>
                <Text style={tema.estilo({ color: e.color, fontFamily: D.cuerpo, fontSize: 13 })}>{e.texto}</Text>
              </View>
              <View style={{ transform: [{ rotate: expandido ? "270deg" : "90deg" }] }}>
                <Icono nombre="chevron" size={22} color={tema.color(D.secundario)} />
              </View>
            </Pressable>
            {expandido && (
              <View style={{ paddingHorizontal: 14, paddingBottom: 16, gap: 14 }}>
                <Text style={tema.estilo({ color: D.secundario, fontFamily: D.cuerpo, fontSize: 14, lineHeight: 21 })}>
                  {DOCUMENTOS[tipo].detalle}
                </Text>
                <FormularioDocumento
                  tipo={tipo}
                  borrador={borradores[tipo] ?? {}}
                  vehiculoId={vehiculoId}
                  anioVehiculo={anioVehiculo}
                  error={errores[tipo]}
                  deshabilitado={deshabilitado}
                  onCambiar={(c) => onCambiar(tipo, c)}
                />
                {pie?.(tipo)}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}
