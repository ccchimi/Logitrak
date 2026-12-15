import React, { useRef, useState } from "react";
import { Keyboard, Text, View } from "react-native";
import Boton from "../Boton";
import CampoFormulario from "../CampoFormulario";
import Icono from "../Icono";
import Transicion from "../Transicion";
import { useTema } from "../../hooks/useTema";
import { guardarCuentaCobro, type CuentaCobro } from "../../services/cobrosService";
import { cbuValido, cuitValido, formatearCuit, soloDigitos } from "../../helpers/datosBancarios";
import type { RefTextInput } from "../../types/refs";
import { s } from "./estilos";

type Datos = Pick<CuentaCobro, "titular" | "cuit" | "cbuCvu">;
type Campo = keyof Datos;

export function validarCuenta(d: Datos) {
  const e: Partial<Record<Campo, string>> = {};
  if (d.titular.trim().length < 3) e.titular = "Ingresá al menos 3 caracteres.";
  if (d.titular.trim().length > 120) e.titular = "Usá hasta 120 caracteres.";
  if (!cuitValido(d.cuit)) e.cuit = "El CUIT o CUIL no es válido. Revisá los 11 números.";
  if (!cbuValido(d.cbuCvu)) e.cbuCvu = "El CBU o CVU no es válido. Revisá los 22 números.";
  return e;
}

function Formulario({ cuenta, cancelar, confirmar }: {
  cuenta: CuentaCobro | null; cancelar: () => void; confirmar: (cuenta: CuentaCobro) => void;
}) {
  const { colores } = useTema();
  const [datos, cambiar] = useState<Datos>({
    titular: cuenta?.titular ?? "", cuit: cuenta?.cuit ?? "", cbuCvu: cuenta?.cbuCvu ?? "",
  });
  const [visitados, visitar] = useState<Partial<Record<Campo, boolean>>>({});
  const [error, avisar] = useState("");
  const [ocupado, ocupar] = useState(false);
  const enviando = useRef(false);
  const titular = useRef<RefTextInput>(null);
  const cuit = useRef<RefTextInput>(null);
  const cbuCvu = useRef<RefTextInput>(null);
  const errores = validarCuenta(datos);

  function campo(nombre: Campo, longitud?: number) {
    const completo = datos[nombre].length >= (longitud ?? 3);
    return {
      apilado: true, obligatorio: true, editable: !ocupado,
      error: visitados[nombre] || completo ? errores[nombre] : undefined,
      onBlur: () => visitar(v => ({ ...v, [nombre]: true })),
      onChangeText: (valor: string) => {
        avisar("");
        cambiar(d => ({ ...d, [nombre]: longitud ? soloDigitos(valor) : valor }));
      },
    };
  }

  async function guardar() {
    if (enviando.current) return;
    const primero = (Object.keys(errores) as Campo[])[0];
    if (primero) {
      visitar({ titular: true, cuit: true, cbuCvu: true });
      const refs = { titular, cuit, cbuCvu };
      refs[primero].current?.focus();
      return;
    }
    Keyboard.dismiss();
    enviando.current = true;
    ocupar(true);
    avisar("");
    try {
      const r = await guardarCuentaCobro({ ...datos, titular: datos.titular.trim() });
      if (r.exito) confirmar(r.cuenta);
      else avisar(r.error || "No pudimos guardar la cuenta.");
    } catch {
      avisar("No pudimos confirmar el guardado. Revisá tu conexión y volvé a intentar.");
    } finally {
      enviando.current = false;
      ocupar(false);
    }
  }

  const banco = datos.cbuCvu;
  return (
    <View style={s.grupo}>
      <CampoFormulario {...campo("titular")} ref={titular} label="Titular de la cuenta"
        autoFocus={!!cuenta} value={datos.titular} autoComplete="name" placeholder="Como figura en tu cuenta"
        returnKeyType="next" onSubmitEditing={() => cuit.current?.focus()} />
      <CampoFormulario {...campo("cuit", 11)} ref={cuit} label="CUIT o CUIL" keyboardType="number-pad"
        value={formatearCuit(datos.cuit)} ayuda="Ingresá los 11 dígitos del titular."
        returnKeyType="next" onSubmitEditing={() => cbuCvu.current?.focus()} />
      <CampoFormulario {...campo("cbuCvu", 22)} ref={cbuCvu} label="CBU o CVU" keyboardType="number-pad"
        value={banco.length === 22 ? banco.slice(0, 8) + " " + banco.slice(8) : banco}
        ayuda={`${banco.length} de 22 dígitos. Usá una cuenta bancaria o billetera virtual a tu nombre.`}
        returnKeyType="done" onSubmitEditing={() => void guardar()} />
      {!!error && <Text accessibilityRole="alert" style={[s.texto, { color: colores.error }]}>{error}</Text>}
      <Boton texto={cuenta ? "Actualizar cuenta" : "Guardar cuenta"} ocupado={ocupado} onPress={() => void guardar()} />
      {cuenta && <Boton secundario texto="Cancelar" disabled={ocupado} onPress={cancelar} />}
    </View>
  );
}

export default function CuentaDestino({ inicial, pendiente }: { inicial: CuentaCobro | null; pendiente: boolean }) {
  const { estilo, colores } = useTema();
  const [cuenta, actualizar] = useState(inicial);
  const [editando, editar] = useState(!inicial);
  const [guardada, confirmar] = useState(false);
  return (
    <Transicion cambio={editando} style={s.grupo}>
      <View style={s.fila}>
        <Icono nombre="card" color={colores.acento} />
        <Text accessibilityRole="header" style={estilo(s.seccion)}>
          {cuenta ? "Cuenta de destino" : "Cargá tu cuenta de cobro"}
        </Text>
      </View>
      {!cuenta && pendiente && <Text style={estilo(s.texto)}>Sin una cuenta cargada no podemos transferirte lo que ya ganaste.</Text>}
      {cuenta && !editando ? (
        <>
          <View style={estilo(s.tarjeta)}>
            <Text style={[s.etiqueta, { color: colores.acento }]}>{cuenta.tipo === "CVU" ? "Billetera virtual" : "Cuenta bancaria"}</Text>
            <View style={s.dato}>
              <Text style={estilo(s.texto)}>Titular</Text>
              <Text style={estilo(s.valor)}>{cuenta.titular}</Text>
            </View>
            <View style={[s.fila, s.extremos]}>
              <Text style={estilo(s.valor)}>{cuenta.tipo} •••• {cuenta.cbuCvu.slice(-4)}</Text>
              <Text style={estilo(s.texto)}>CUIT/CUIL •••• {cuenta.cuit.slice(-4)}</Text>
            </View>
          </View>
          {guardada && <Text accessibilityLiveRegion="polite" style={[s.texto, { color: colores.exito }]}>Guardamos tu {cuenta.tipo}.</Text>}
          <Boton secundario texto="Modificar cuenta" icono="edit" onPress={() => { confirmar(false); editar(true); }} />
        </>
      ) : (
        <Formulario cuenta={cuenta} cancelar={() => editar(false)}
          confirmar={nueva => { actualizar(nueva); editar(false); confirmar(true); }} />
      )}
    </Transicion>
  );
}
