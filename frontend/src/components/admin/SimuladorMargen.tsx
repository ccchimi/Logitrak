import React, { useState } from "react";
import { View } from "react-native";
import { ejemploMargen, simularMargen } from "../../helpers/simularMargen";
import CampoFormulario from "../CampoFormulario";
import { ChipAdmin, PanelAdmin, TextoAdmin } from "./ElementosAdmin";

const campos: [keyof typeof ejemploMargen, string][] = [
  ["tarifa", "Tarifa por viaje ($)"], ["chofer", "Porcentaje del chofer (%)"],
  ["pasarela", "Costo de cobro con IVA (%)"], ["variables", "Otros costos por viaje ($)"],
  ["fijos", "Costos fijos mensuales ($)"], ["viajes", "Viajes al mes"],
];
const ars = (valor: number) => valor.toLocaleString("es-AR", { style: "currency", currency: "ARS" });

export default function SimuladorMargen() {
  const [abierto, abrir] = useState(false);
  const [datos, cambiar] = useState(ejemploMargen);
  const r = simularMargen(datos);
  return (
    <PanelAdmin>
      <ChipAdmin texto="Simular rentabilidad" activo={abierto} onPress={() => abrir(!abierto)} />
      {abierto && <View style={{ gap: 12 }}>
        <TextoAdmin tipo="muted">Ejemplo en pesos sin cupones. Los cambios no afectan las tarifas ni los pagos reales. Ingresá los montos sin separadores de miles.</TextoAdmin>
        {campos.map(([clave, label]) => (
          <CampoFormulario key={clave} apilado label={label} value={datos[clave]}
            keyboardType={clave === "viajes" ? "number-pad" : "decimal-pad"}
            onChangeText={valor => cambiar(prev => ({ ...prev, [clave]: valor }))} />
        ))}
        {r ? <>
          <TextoAdmin>Pago al chofer · {ars(r.pago)}</TextoAdmin>
          <TextoAdmin>Costo de cobro · {ars(r.pasarela)}</TextoAdmin>
          <TextoAdmin>Margen por viaje · {ars(r.margen)}</TextoAdmin>
          <TextoAdmin tipo="heading">Resultado mensual · {ars(r.mensual)}</TextoAdmin>
          <TextoAdmin>{r.equilibrio === null ? "Sin margen positivo para cubrir los costos fijos" : `Equilibrio mensual · ${r.equilibrio} viajes`}</TextoAdmin>
        </> : <TextoAdmin>Revisá los valores. Usá una tarifa positiva, porcentajes de 0 a 100 y viajes enteros.</TextoAdmin>}
        <ChipAdmin texto="Restaurar ejemplo" activo={false} onPress={() => cambiar(ejemploMargen)} />
      </View>}
    </PanelAdmin>
  );
}
