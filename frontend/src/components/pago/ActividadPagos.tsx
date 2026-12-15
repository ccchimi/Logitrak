import React from "react";
import { Text, View } from "react-native";
import { fechaLarga, NOMBRE_ESTADO_PAGO, pesos } from "../../helpers/detalleEnvio";
import { porPagar, usePagosPorEnvio } from "../../hooks/usePagosPorEnvio";
import { useTema } from "../../hooks/useTema";
import type { NavegacionPagos } from "../../screens/MetodosScreen";
import type { Envio } from "../../services/enviosService";
import { estilosMetodos as s } from "../../styles/MetodosStyles";
import Boton from "../Boton";
import Icono from "../Icono";

function estadoHistorial(e: Envio) {
  if (e.estadoPago === "pendiente" || e.estadoPago === "rechazado") {
    return e.estado === "cancelado" ? "Envío cancelado" : "Plazo vencido";
  }
  return NOMBRE_ESTADO_PAGO[e.estadoPago];
}

export default function ActividadPagos({ navigation }: { navigation: NavegacionPagos }) {
  const { estilo, colores } = useTema();
  const { envios, ahora, cargando, error, siguiente, cargar, verificando, verificar, aviso } = usePagosPorEnvio();
  const pendientes = envios.filter(e => porPagar(e, ahora));
  const historial = envios.filter(e => !porPagar(e, ahora));
  const ocupado = cargando || !!verificando;

  function abrirPago(e: Envio) {
    navigation.navigate("Pago", {
      envioCodigo: e.codigo, monto: e.precio, moneda: e.moneda,
      seguimiento: {
        envioCodigo: e.codigo, referencia: e.codigo, origen: e.origen, destino: e.destino,
        producto: e.descripcionCarga, vehiculo: e.vehiculoNombre, precio: e.precio,
      },
    });
  }

  function registro(e: Envio, pendiente: boolean) {
    const colorHistorial = e.estadoPago === "pagado" ? colores.exito : colores.secundario;
    return (
      <View key={e.codigo} style={estilo(s.registro)}>
        <View style={s.acciones}>
          <Text style={estilo(s.nombre)}>{e.codigo}</Text>
          <Text style={[s.estado, { color: pendiente ? colores.acento : colorHistorial }]}>
            {pendiente ? NOMBRE_ESTADO_PAGO[e.estadoPago] : estadoHistorial(e)}
          </Text>
        </View>
        <View style={{ gap: 4 }}>
          <Text style={estilo(s.texto)}>{e.origen} → {e.destino}</Text>
          <Text style={estilo(s.texto)}>
            {pendiente && e.pagoVenceEn ? "Vence el " + fechaLarga(e.pagoVenceEn) :
              "Envío creado el " + fechaLarga(e.creadoEn)}
          </Text>
        </View>
        <View style={s.acciones}>
          {pendiente && (
            <Boton texto={verificando === e.codigo ? "Verificando…" : "Pagar " + pesos(e.precio, e.moneda)}
              ocupado={verificando === e.codigo} disabled={ocupado}
              onPress={() => void verificar(e.codigo, abrirPago)} />
          )}
          <Boton secundario texto="Ver detalle" disabled={ocupado}
            onPress={() => navigation.navigate("DetalleEnvio", { codigo: e.codigo })} />
        </View>
      </View>
    );
  }

  const completo = !cargando && !error && !siguiente;
  const sinHistorial = completo ? "Todavía no hay envíos en el historial." : "Sin resultados entre los envíos cargados.";
  const accion = error ? "Reintentar" : "Cargar más envíos";
  return (
    <View style={s.opciones}>
      <View style={estilo(s.panel)}>
        <Text accessibilityRole="header" style={estilo(s.seccion)}>Pagos pendientes</Text>
        {!!aviso && <Text accessibilityRole="alert" style={estilo(s.texto)}>{aviso}</Text>}
        {pendientes.map(e => registro(e, true))}
        {!pendientes.length && completo && (
          <View style={s.vacio}>
            <View style={s.fila}>
              <Icono nombre="check" color={colores.exito} />
              <Text style={[estilo(s.texto), { flexShrink: 1 }]}>No tenés envíos por pagar.</Text>
            </View>
            <Boton texto="Solicitar un envío" onPress={() => navigation.navigate("SolicitudEnvio")} />
          </View>
        )}
        {!pendientes.length && siguiente && (
          <Text style={estilo(s.texto)}>Sin pendientes entre los envíos cargados.</Text>
        )}
      </View>
      {(completo || !!envios.length) && (
        <View style={estilo(s.panel)}>
          <Text accessibilityRole="header" style={estilo(s.seccion)}>Historial por envío</Text>
          <Text style={estilo(s.texto)}>
            {historial.length ? "Abrí el detalle para consultar las operaciones y los comprobantes disponibles."
              : sinHistorial}
          </Text>
          {historial.map(e => registro(e, false))}
        </View>
      )}
      {error && <Text accessibilityRole="alert" style={[s.texto, { color: colores.error }]}>
        No pudimos cargar los envíos. Revisá tu conexión e intentá de nuevo.
      </Text>}
      {(error || cargando || !!siguiente) && (
        <Boton secundario texto={cargando ? "Cargando envíos…" : accion}
          ocupado={cargando} disabled={ocupado} onPress={() => void cargar(siguiente)} />
      )}
    </View>
  );
}
