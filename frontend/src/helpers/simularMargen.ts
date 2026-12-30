export const ejemploMargen = {
  tarifa: "15000", chofer: "78", pasarela: "7,986",
  variables: "300", fijos: "500000", viajes: "300",
};

function numero(texto: string, patron: RegExp, maximo: number) {
  const valor = Number(texto.replace(",", "."));
  return patron.test(texto) && valor <= maximo ? valor : NaN;
}

const pesos = (texto: string) => numero(texto, /^\d+([.,]\d{1,2})?$/, 1000000000);
const tasa = (texto: string) => numero(texto, /^\d+([.,]\d{1,4})?$/, 100);

export function simularMargen(datos: typeof ejemploMargen) {
  const cobro = Math.round(pesos(datos.tarifa) * 100);
  const porcentaje = tasa(datos.chofer);
  const comision = tasa(datos.pasarela);
  const variables = Math.round(pesos(datos.variables) * 100);
  const fijos = Math.round(pesos(datos.fijos) * 100);
  const viajes = numero(datos.viajes, /^\d+$/, 1000000);
  if (!cobro || ![porcentaje, comision, variables, fijos, viajes].every(Number.isFinite)) return null;

  // El pago al chofer se redondea a $50 como en las ofertas del servidor.
  const pago = Math.round(cobro * porcentaje / 500000) * 5000;
  const tasaEntera = Math.round(comision * 10000);
  if (!Number.isSafeInteger(cobro * tasaEntera)) return null;
  const pasarela = Math.round(cobro * tasaEntera / 1000000);
  const margen = cobro - pago - pasarela - variables;
  const mensual = margen * viajes - fijos;
  if (!Number.isSafeInteger(mensual)) return null;
  return {
    pago: pago / 100, pasarela: pasarela / 100, margen: margen / 100,
    mensual: mensual / 100, equilibrio: margen > 0 ? Math.ceil(fijos / margen) : null,
  };
}
