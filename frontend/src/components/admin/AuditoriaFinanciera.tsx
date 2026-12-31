import React, { useState } from "react";
import { View } from "react-native";
import { llamarApi } from "../../services/api";
import Boton from "../Boton";
import { PanelAdmin, TextoAdmin } from "./ElementosAdmin";

const acciones = {
  reembolso: "Reintegro directo",
  archivo: "Reintegro al archivar",
  cancelacion: "Reintegro al cancelar",
  devolucion_manual: "Devolución manual",
  pago_chofer: "Liquidación pagada",
  anulacion_chofer: "Liquidación anulada",
  tarifario: "Tarifario publicado",
};

interface Registro {
  id: string;
  actorId: number | null;
  fecha: string;
  accion: keyof typeof acciones;
  codigo: string;
  monto: string | null;
  moneda: string | null;
  resultado: string;
  modo: string | null;
  porcentajeChofer: string | null;
}

function Movimiento({ op }: { op: Registro }) {
  const importe = Number(op.monto).toLocaleString("es-AR", { minimumFractionDigits: 2 });
  return (
    <View style={{ gap: 4, paddingVertical: 8 }}>
      <TextoAdmin>{acciones[op.accion]} · {op.codigo}</TextoAdmin>
      <TextoAdmin tipo="muted">
        {op.accion === "tarifario" ? `Chofer: ${op.porcentajeChofer}%` : `${op.moneda} ${importe}`}
        {op.modo && op.modo !== "real" ? " · Prueba" : ""}
        {op.resultado === "reembolso_pendiente" ? " · Pendiente de devolución" : ""}
        {op.resultado === "reembolsado" ? " · Devuelto" : ""}
      </TextoAdmin>
      <TextoAdmin tipo="muted">
        {op.actorId ? "Cuenta #" + op.actorId : "Cuenta eliminada"} · {new Date(op.fecha).toLocaleString("es-AR")}
      </TextoAdmin>
    </View>
  );
}

export default function AuditoriaFinanciera() {
  const [abierto, abrir] = useState(false);
  const [registros, guardar] = useState<Registro[]>([]);
  const [antes, cursor] = useState<string | null>(null);
  const [error, fallo] = useState(false);
  const [cargando, ocupar] = useState(false);

  async function cargar() {
    ocupar(true);
    fallo(false);
    try {
      const sufijo = antes ? "?antes=" + encodeURIComponent(antes) : "";
      const r = await llamarApi<{ exito: true; operaciones: Registro[]; siguiente: string | null }>(
        "/api/admin/auditoria-financiera" + sufijo, { conAuth: true },
      );
      if (!r.exito) throw new Error(r.error);
      guardar(prev => prev.concat(r.operaciones));
      cursor(r.siguiente);
    } catch {
      fallo(true);
    } finally {
      ocupar(false);
    }
  }

  function alternar() {
    abrir(!abierto);
    if (!abierto) void cargar();
    else {
      guardar([]);
      cursor(null);
      fallo(false);
    }
  }

  return (
    <PanelAdmin>
      <Boton texto={abierto ? "Cerrar auditoría financiera" : "Ver auditoría financiera"}
        secundario onPress={alternar} disabled={cargando} />
      {abierto && <>
        <TextoAdmin tipo="muted">Operaciones administrativas desde la activación del registro, de más reciente a más antigua.</TextoAdmin>
        {registros.map(op => <Movimiento key={op.id} op={op} />)}
        {cargando && <TextoAdmin>Cargando operaciones…</TextoAdmin>}
        {error && <TextoAdmin>No se pudo consultar la auditoría.</TextoAdmin>}
        {!cargando && !error && !registros.length && <TextoAdmin>Sin operaciones registradas.</TextoAdmin>}
        {!cargando && (antes || error) && (
          <Boton texto={error ? "Reintentar" : "Ver operaciones anteriores"} secundario onPress={() => void cargar()} />
        )}
      </>}
    </PanelAdmin>
  );
}
