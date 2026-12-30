import { pagoChoferDe } from '../src/servicios/pagos/tarifa.js';

const args = process.argv.slice(2);
const [tarifa, porcentaje, variables, fijos, viajes] = args.map(Number);
if (args.length !== 5 || args.some((v, i) => !(i === 1 ? /^\d+(\.\d{1,4})?$/ : /^\d+(\.\d{1,2})?$/).test(v) ||
    Number(v) > 1e10) || !tarifa || porcentaje > 100 ||
    !Number.isInteger(viajes) || viajes > 1e6) {
    console.error('Uso: node backend/scripts/margen.mjs tarifa porcentajePasarela variablesPorViaje fijosMensuales viajesMensuales');
    process.exit(1);
}

// Cálculos en centavos. La pasarela se aplica al total cobrado sin descuentos.
const cobro = Math.round(tarifa * 100);
const chofer = pagoChoferDe(tarifa) * 100;
const tasa = BigInt(Math.round(porcentaje * 10000));
const pasarela = Number((BigInt(cobro) * tasa + 500000n) / 1000000n);
const margen = cobro - chofer - pasarela - Math.round(variables * 100);
const costos = Math.round(fijos * 100);
const resultado = margen * viajes - costos;
if (!Number.isSafeInteger(resultado)) throw new RangeError('Proyección fuera de rango');
console.table({
    pagoChoferARS: chofer / 100,
    pasarelaARS: pasarela / 100,
    margenPorViajeARS: margen / 100,
    resultadoMensualARS: resultado / 100,
    viajesParaCubrirFijos: margen > 0 ? Math.ceil(costos / margen) : 'Sin margen positivo',
});
