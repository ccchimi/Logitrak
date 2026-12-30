import { ejemploMargen, simularMargen } from "../simularMargen";

test("coincide con el simulador de consola", () => {
  expect(simularMargen(ejemploMargen)).toEqual({
    pago: 11700, pasarela: 1197.9, margen: 1802.1, mensual: 40630, equilibrio: 278,
  });
});

test("redondea a 50 y contempla pérdidas y meses sin viajes", () => {
  expect(simularMargen({ ...ejemploMargen, tarifa: "12000", viajes: "0" }))
    .toMatchObject({ pago: 9350, mensual: -500000, equilibrio: 360 });
  expect(simularMargen({ ...ejemploMargen, variables: "5000" })?.equilibrio).toBeNull();
});

test.each([{ viajes: "1,5" }, { chofer: "101" }, { tarifa: "0" }, { pasarela: "" }, { fijos: "-1" }])(
  "rechaza %j", cambio => expect(simularMargen({ ...ejemploMargen, ...cambio })).toBeNull()
);
