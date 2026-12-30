import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { EstadoLiquidacion, Liquidacion } from "../../services/cobrosService";
import { useTema } from "../../hooks/useTema";
import { DISENO as D } from "../../theme/diseno";
import { formatearARS } from "../../helpers/formato";
import Boton from "../Boton";
import Transicion from "../Transicion";
import { s } from "./estilos";

const estados = {
  pendiente: "Pendiente", en_proceso: "En proceso", pagada: "Pagada", fallida: "Fallida", anulada: "Anulada",
};
type Filtro = EstadoLiquidacion | "todas";
const opciones: Filtro[] = ["todas", "pendiente", "en_proceso", "pagada", "fallida", "anulada"];
const pagina = 8;

export function fecha(iso: string) {
  const valor = new Date(iso);
  return Number.isFinite(valor.getTime()) ? valor.toLocaleString("es-AR", {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  }) : "Fecha no disponible";
}

export function importe(valor: number) {
  return Number.isFinite(valor) && !Number.isInteger(valor)
    ? "$" + valor.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : formatearARS(valor);
}

function Movimiento({ item }: { item: Liquidacion }) {
  const { colores: c, estilo } = useTema();
  const color = { pendiente: c.acento, en_proceso: c.texto, pagada: c.exito, fallida: c.error, anulada: c.secundario }[item.estado];
  return (
    <View style={estilo(s.division)}>
      <View style={[s.fila, s.extremos]}>
        <Text selectable style={estilo(s.valor)}>{item.envioCodigo ?? item.codigo}</Text>
        <Text style={[s.etiqueta, s.estado, { color, backgroundColor: c.fondo }]}>{estados[item.estado]}</Text>
      </View>
      <Text style={estilo(s.texto)}>Registrada el {fecha(item.creadoEn)}</Text>
      <View style={s.fila}>
        {([["Tarifa", item.tarifa], ["Comisión", item.comision], ["Tu importe", item.monto]] as const).map(([titulo, valor]) => (
          <View key={titulo} style={[s.dato, s.celda]}>
            <Text style={estilo(s.texto)}>{titulo}</Text>
            <Text style={[s.valor, { color: titulo === "Tu importe" ? c.acento : c.texto }]}>{importe(valor)}</Text>
          </View>
        ))}
      </View>
      {item.estado === "pendiente" && <Text style={estilo(s.texto)}>Fin de la espera · {fecha(item.disponibleEn)}</Text>}
      {item.estado === "fallida" && <Text style={[s.texto, { color }]}>La transferencia falló. Revisá tu cuenta o contactá a soporte.</Text>}
      {item.estado === "anulada" && (
        <Text style={estilo(s.texto)}>
          Logitrak anuló esta liquidación{item.motivoAnulacion ? `: ${item.motivoAnulacion}` : ""}. No se transfiere.
        </Text>
      )}
      {item.pagadoEn && <Text style={estilo(s.texto)}>Pago registrado el {fecha(item.pagadoEn)}</Text>}
      {item.cuenta && <Text style={estilo(s.texto)}>Cuenta de destino · •••• {item.cuenta.slice(-4)}</Text>}
      {item.referencia && <Text selectable style={estilo([s.texto, s.referencia])}>Referencia · {item.referencia}</Text>}
    </View>
  );
}

export default function Movimientos({ lista }: { lista: Liquidacion[] }) {
  const { colores: c, estilo } = useTema();
  const [filtro, elegir] = useState<Filtro>("todas");
  const [limite, mostrar] = useState(pagina);
  const visibles = lista.filter(l => filtro === "todas" || l.estado === filtro);
  return (
    <View style={estilo(s.panel)}>
      <Text accessibilityRole="header" style={estilo(s.seccion)}>Movimientos</Text>
      {!lista.length ? (
        <Text style={estilo(s.texto)}>Todavía no tenés liquidaciones registradas.</Text>
      ) : (
        <>
          <View style={s.fila}>
            {opciones.map(opcion => {
              const activo = filtro === opcion;
              return (
                <Pressable key={opcion} accessibilityRole="button" accessibilityState={{ selected: activo }}
                  onPress={() => { elegir(opcion); mostrar(pagina); }}
                  style={({ pressed }) => [s.filtro, {
                    borderColor: activo ? D.amarillo : c.borde, backgroundColor: activo ? D.amarillo : c.superficie,
                    opacity: pressed ? 0.65 : 1,
                  }]}>
                  <Text style={[s.etiqueta, { color: activo ? D.fondo : c.texto }]}>
                    {opcion === "todas" ? "Todas" : estados[opcion]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text accessibilityLiveRegion="polite" style={estilo(s.texto)}>
            {visibles.length ? `Mostrando ${Math.min(limite, visibles.length)} de ${visibles.length}` : "No hay movimientos con este estado."}
          </Text>
          <Transicion cambio={filtro} style={s.grupo}>
            {visibles.slice(0, limite).map(item => <Movimiento key={item.codigo} item={item} />)}
          </Transicion>
          {visibles.length > limite && <Boton secundario texto="Ver más movimientos" onPress={() => mostrar(n => n + pagina)} />}
        </>
      )}
    </View>
  );
}
