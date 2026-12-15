import React, { useState } from "react";
import { Text } from "react-native";
import { useTema } from "../../hooks/useTema";
import CampoFormulario from "../CampoFormulario";
import Dialogo, { Acciones, useOperacion } from "./Dialogo";
import { s } from "./estilos";

type Resultado = { exito: true; mensaje: string } | { exito: false; error: string };

export default function ConfirmarClave({ eliminar, onClose, solicitar, alCompletar }: {
  eliminar?: boolean;
  onClose: () => void;
  solicitar: (clave: string) => Promise<Resultado>;
  alCompletar: (mensaje: string) => void;
}) {
  const tema = useTema();
  const [clave, setClave] = useState("");
  const { ocupado, error, setError, ejecutar } = useOperacion();
  const confirmar = () => ejecutar(async () => {
    if (!clave) return setError("Ingresá tu contraseña actual.");
    const resultado = await solicitar(clave);
    if (!resultado.exito) return setError(resultado.error);
    setClave("");
    alCompletar(resultado.mensaje);
  });
  return (
    <Dialogo titulo={eliminar ? "¿Eliminar tu cuenta?" : "Descargar mis datos"}
      icono={eliminar ? "delete" : "lock"} peligro={eliminar} ocupado={ocupado} onCerrar={onClose}>
      <Text style={tema.estilo(s.description)}>
        {eliminar
          ? "Se borrarán tu nombre, usuario, direcciones y conversaciones de soporte. Si sos chofer, también se eliminarán tus datos y las fotos de tu DNI. Se conservarán los comprobantes de pago sin tus datos personales."
          : "La copia incluye tus datos de cuenta, cotizaciones, envíos, pagos, cupones, consultas de soporte, notificaciones e ingresos. No incluye tu contraseña."}
      </Text>
      <Text style={tema.estilo(eliminar ? s.warning : s.description)}>
        {eliminar
          ? "No podrás volver a ingresar. Esta acción es irreversible."
          : "Si hay archivos disponibles, el ZIP incluye el JSON y las fotos y adjuntos. Guardá la copia en un lugar seguro."}
      </Text>
      <CampoFormulario label="Contraseña actual" revelarClave autoCapitalize="none" autoCorrect={false}
        autoComplete="current-password" value={clave} editable={!ocupado} error={error}
        onChangeText={v => { setClave(v); setError(""); }}
        onSubmitEditing={eliminar ? undefined : confirmar} />
      <Acciones texto={eliminar ? "Eliminar mi cuenta definitivamente" : "Descargar"}
        deshabilitado={eliminar && !clave} ocupado={ocupado} peligro={eliminar} onCerrar={onClose} onConfirmar={confirmar} />
    </Dialogo>
  );
}
