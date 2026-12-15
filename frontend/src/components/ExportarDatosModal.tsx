import React from "react";
import { exportarDatosCuenta } from "../services/perfilService";
import { guardarArchivo, guardarZip } from "../services/descargas";
import { avisoArchivosNoIncluidos, contenidoDelArchivo, resumenExportacion } from "../helpers/exportacion";
import ConfirmarClave from "./perfil/ConfirmarClave";

interface Props {
  visible: boolean;
  onClose: () => void;
  onDescargado: (mensaje: string) => void;
}

async function descargar(contrasena: string) {
  const r = await exportarDatosCuenta(contrasena);
  if (!r.exito) return r;
  const guardado = r.zipBase64
    ? await guardarZip(r.archivo, r.zipBase64)
    : await guardarArchivo(r.archivo, contenidoDelArchivo(r.datos));
  if (!guardado.exito) return guardado;
  const aviso = avisoArchivosNoIncluidos(r.datos);
  const partes = [guardado.mensaje, `Incluye ${resumenExportacion(r.datos)}.`, aviso].filter(Boolean);
  return { exito: true as const, mensaje: partes.join(" ") };
}

export default function ExportarDatosModal({ visible, onClose, onDescargado }: Props) {
  return visible ? (
    <ConfirmarClave onClose={onClose} solicitar={descargar} alCompletar={onDescargado} />
  ) : null;
}
