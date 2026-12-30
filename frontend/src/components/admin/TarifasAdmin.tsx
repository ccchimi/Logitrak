import React, { useState } from "react";
import { View } from "react-native";
import CampoFormulario from "../CampoFormulario";
import { ChipAdmin, PanelAdmin, TextoAdmin } from "./ElementosAdmin";
import { obtenerTarifas, publicarTarifas, Registro, Tarifario, unidades, Unidad } from "../../services/tarifasService";

const nombres = { moto: "Moto", utilitario: "Utilitario", furgon: "Furgón", camion: "Camión" };
const resumen = (t: Tarifario) => unidades.map(u => nombres[u] + " $" + t.minimos[u].toLocaleString("es-AR")).join(" · ");
const comision = (t: Tarifario) => (100 - t.porcentajeChofer).toLocaleString("es-AR", { maximumFractionDigits: 2 });

function Editor({ actual, guardar, ocupado }: {
  actual: Tarifario;
  guardar: (t: Tarifario & { motivo: string }) => void;
  ocupado: boolean;
}) {
  const [pisos, editar] = useState(() => Object.fromEntries(unidades.map(u => [u, String(actual.minimos[u])])));
  const [parte, porcentaje] = useState(String(actual.porcentajeChofer));
  const [motivo, justificar] = useState("");
  const [revision, revisar] = useState(false);
  const porcentajeChofer = Number(parte.replace(",", "."));
  const valido = /^\d+([.,]\d{1,2})?$/.test(parte) && porcentajeChofer > 0 && porcentajeChofer <= 100;
  const pisoValido = (u: Unidad) => /^\d+$/.test(pisos[u]) && Number(pisos[u]) <= 100000000 && Number(pisos[u]) % 50 === 0;
  const minimos = Object.fromEntries(unidades.map(u => [u, Number(pisos[u])])) as Tarifario["minimos"];
  const cambio = { version: actual.version, minimos, porcentajeChofer, motivo: motivo.trim() };
  const distinto = porcentajeChofer !== actual.porcentajeChofer || unidades.some(u => minimos[u] !== actual.minimos[u]);
  const listo = distinto && valido && unidades.every(pisoValido) && cambio.motivo.length >= 5;
  if (revision) return (
    <View style={{ gap: 10 }}>
      <TextoAdmin tipo="heading">Confirmar cambios para nuevas cotizaciones</TextoAdmin>
      <TextoAdmin>{resumen(cambio)}</TextoAdmin>
      <TextoAdmin>Chofer {porcentajeChofer}% · Logitrak {comision(cambio)}% antes de costos y redondeo.</TextoAdmin>
      <TextoAdmin>{cambio.motivo}</TextoAdmin>
      <TextoAdmin tipo="muted">El mínimo se aplica antes de cupones. Un vehículo sin mínimo puede resultar más barato. Las cotizaciones guardadas conservan sus condiciones.</TextoAdmin>
      {!ocupado && <>
        <ChipAdmin activo texto="Publicar tarifas" onPress={() => guardar(cambio)} />
        <ChipAdmin activo={false} texto="Volver a editar" onPress={() => revisar(false)} />
      </>}
    </View>
  );
  return (
    <View style={{ gap: 10 }}>
      <TextoAdmin tipo="muted">Mínimos en pesos, sin puntos de miles. Cero desactiva el mínimo. El pago al chofer se redondea a $50.</TextoAdmin>
      {unidades.map(u => <CampoFormulario key={u} apilado label={nombres[u] + " · mínimo ($)"} keyboardType="number-pad"
        value={pisos[u]} onChangeText={v => editar(prev => ({ ...prev, [u]: v }))}
        error={pisoValido(u) ? undefined : "Usá múltiplos de 50 entre 0 y 100.000.000."} />)}
      <CampoFormulario apilado label="Pago al chofer (%)" value={parte} onChangeText={porcentaje} keyboardType="decimal-pad"
        error={valido ? undefined : "Ingresá más de 0 y hasta 100, con dos decimales como máximo."} />
      <CampoFormulario apilado label="Motivo del cambio" value={motivo} onChangeText={justificar} maxLength={200} ayuda="Entre 5 y 200 caracteres." />
      {listo && !ocupado && <ChipAdmin activo texto="Revisar cambios" onPress={() => revisar(true)} />}
    </View>
  );
}

export default function TarifasAdmin() {
  const [abierto, abrir] = useState(false);
  const [actual, fijar] = useState<Tarifario>();
  const [historial, listar] = useState<Registro[]>([]);
  const [ocupado, esperar] = useState(false);
  const [mensaje, avisar] = useState("");
  async function cargar() {
    esperar(true);
    avisar("");
    fijar(undefined);
    const r = await obtenerTarifas();
    if (r.exito) {
      fijar(r.actual);
      listar(r.historial);
    } else avisar(r.error);
    esperar(false);
  }
  async function guardar(cambio: Tarifario & { motivo: string }) {
    esperar(true);
    const r = await publicarTarifas(cambio);
    if (r.exito) {
      fijar(r.actual);
      listar(prev => [r.actual, ...prev].slice(0, 20));
      avisar("Tarifas publicadas para nuevas cotizaciones.");
    } else avisar(r.error);
    esperar(false);
  }
  return (
    <PanelAdmin>
      <ChipAdmin texto="Tarifas y comisiones" activo={abierto} onPress={() => {
        if (ocupado) return;
        if (!abierto) void cargar();
        abrir(!abierto);
      }} />
      {abierto && <View style={{ gap: 12 }}>
        {ocupado && <TextoAdmin>Procesando…</TextoAdmin>}
        {!!mensaje && <TextoAdmin>{mensaje}</TextoAdmin>}
        {actual && <>
          <TextoAdmin tipo="heading">Versión vigente {actual.version} · Comisión {comision(actual)}%</TextoAdmin>
          <TextoAdmin>{resumen(actual)}</TextoAdmin>
          <Editor key={actual.version} actual={actual} guardar={guardar} ocupado={ocupado} />
          <TextoAdmin tipo="heading">Últimos cambios</TextoAdmin>
          {!historial.length && <TextoAdmin>Sin cambios publicados.</TextoAdmin>}
          {historial.map(t => <View key={t.version}>
            <TextoAdmin>v{t.version} · {new Date(t.creadoEn).toLocaleString("es-AR")} · Admin {t.autor ?? "eliminado"}</TextoAdmin>
            <TextoAdmin>{t.motivo}</TextoAdmin>
            <TextoAdmin tipo="muted">{resumen(t)} · Chofer {t.porcentajeChofer}%</TextoAdmin>
          </View>)}
        </>}
        {!ocupado && <ChipAdmin texto="Recargar y descartar edición" activo={false} onPress={cargar} />}
      </View>}
    </PanelAdmin>
  );
}
