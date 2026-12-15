import React from "react";
import { eliminarCuenta } from "../services/perfilService";
import ConfirmarClave from "./perfil/ConfirmarClave";

interface Props {
  visible: boolean;
  onClose: () => void;
  onEliminada: (mensaje: string) => void;
}

export default function EliminarCuentaModal({ visible, onClose, onEliminada }: Props) {
  return visible ? (
    <ConfirmarClave eliminar onClose={onClose} solicitar={eliminarCuenta} alCompletar={onEliminada} />
  ) : null;
}
