import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import Boton from "../components/Boton";
import Icono from "../components/Icono";
import CuentaDestino from "../components/cobros/CuentaDestino";
import Movimientos, { fecha, importe } from "../components/cobros/Movimientos";
import { s } from "../components/cobros/estilos";
import { useTema } from "../hooks/useTema";
import { misLiquidaciones, obtenerCuentaCobro } from "../services/cobrosService";
export { validarCuenta } from "../components/cobros/CuentaDestino";

type ResumenCobros = Extract<Awaited<ReturnType<typeof misLiquidaciones>>, { exito: true }>;

function useConsulta<T extends { exito: true }>(consultar: () => Promise<T | { exito: false; error: string }>) {
  const [resultado, recibir] = useState<T | null>(null);
  const [fallo, fallar] = useState("");
  const [intento, intentar] = useState(0);
  const recargar = useCallback(() => {
    recibir(null);
    fallar("");
    intentar(n => n + 1);
  }, []);
  useEffect(() => {
    let activo = true;
    const mensaje = "No pudimos cargar los datos. Revisá tu conexión.";
    consultar().then(r => {
      if (!activo) return;
      if (r.exito) recibir(r);
      else fallar(r.error || mensaje);
    }).catch(() => { if (activo) fallar(mensaje); });
    return () => { activo = false; };
  }, [consultar, intento]);
  return { datos: resultado, fallo, recargar };
}

function EstadoCarga({ fallo, recargar, nombre }: { fallo: string; recargar: () => void; nombre: string }) {
  const { colores, estilo } = useTema();
  if (!fallo) return (
    <View style={s.fila}>
      <ActivityIndicator color={colores.acento} />
      <Text accessibilityLiveRegion="polite" style={estilo(s.texto)}>Cargando {nombre}…</Text>
    </View>
  );
  return (
    <>
      <Text accessibilityRole="alert" style={[s.texto, { color: colores.error }]}>{fallo}</Text>
      <Boton secundario texto={`Reintentar carga de ${nombre}`} onPress={recargar} />
    </>
  );
}

function Resumen({ totales, esperaHoras, liquidaciones }: ResumenCobros) {
  const { estilo } = useTema();
  const [ahora, marcarHora] = useState(Date.now);
  const proxima = liquidaciones.filter(l => l.estado === "pendiente" && Date.parse(l.disponibleEn) > ahora)
    .sort((a, b) => Date.parse(a.disponibleEn) - Date.parse(b.disponibleEn))[0];
  useEffect(() => {
    if (!proxima) return;
    const demora = Date.parse(proxima.disponibleEn) - Date.now();
    const reloj = setTimeout(() => marcarHora(Date.now()), Math.min(demora, 2_147_483_647));
    return () => clearTimeout(reloj);
  }, [proxima, ahora]);
  return (
    <>
      <View style={s.destacado}>
        <Text style={s.etiqueta}>Por cobrar</Text>
        <Text style={s.saldo}>{importe(totales.porCobrar)}</Text>
      </View>
      <View style={[s.fila, s.extremos]}>
        <Text style={estilo(s.texto)}>Cobrado</Text>
        <Text style={estilo(s.seccion)}>{importe(totales.cobrado)}</Text>
      </View>
      {proxima && (
        <View style={estilo(s.division)}>
          <Text style={estilo(s.valor)}>Próxima liquidación · fin de espera</Text>
          <Text style={estilo(s.texto)}>{fecha(proxima.disponibleEn)} · {importe(proxima.monto)}</Text>
        </View>
      )}
      <Text style={estilo(s.texto)}>
        {esperaHoras === 0 ? "No hay espera después de la entrega." : `El plazo de espera es de ${esperaHoras} h desde la entrega.`}
        {" "}La acreditación depende de la gestión del pago y puede demorar más si hay un reclamo.
      </Text>
      <Text style={estilo(s.texto)}>Los importes ya descuentan la comisión. Por cobrar suma los viajes entregados que todavía no te transferimos, incluidos los que están en proceso o cuya transferencia falló y vamos a reintentar.
        {liquidaciones.length >= 100 && " Solo se incluyen las últimas 100 liquidaciones."}</Text>
    </>
  );
}

export default function CuentaCobroScreen() {
  const { estilo, colores } = useTema();
  const cuenta = useConsulta(obtenerCuentaCobro);
  const resumen = useConsulta(misLiquidaciones);
  return (
    <ScrollView style={{ backgroundColor: colores.fondo }} contentContainerStyle={s.pagina}
      keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <View style={s.contenido}>
        <View style={[s.fila, s.extremos]}>
          <View style={s.fila}>
            <Icono nombre="wallet" color={colores.acento} size={28} />
            <Text accessibilityRole="header" style={estilo(s.titulo)}>Cuenta de cobro</Text>
          </View>
          {resumen.datos && <Boton secundario texto="Actualizar saldos" onPress={resumen.recargar} />}
        </View>
        <View style={s.columnas}>
          <View style={estilo([s.panel, s.columna])}>
            {resumen.datos ? <Resumen {...resumen.datos} /> : <EstadoCarga {...resumen} nombre="liquidaciones" />}
          </View>
          <View style={estilo([s.panel, s.columna])}>
            {cuenta.datos ? (
              <CuentaDestino inicial={cuenta.datos.cuenta} pendiente={(resumen.datos?.totales.porCobrar ?? 0) > 0} />
            ) : <EstadoCarga {...cuenta} nombre="cuenta" />}
          </View>
        </View>
        {resumen.datos && <Movimientos lista={resumen.datos.liquidaciones} />}
      </View>
    </ScrollView>
  );
}
