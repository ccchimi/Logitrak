import {
  categoriaHabilita,
  categoriasPara,
  cuerpoDelDocumento,
  errorDelDocumento,
  fechaIso,
  fechaLegible,
  formatearFecha,
  hoyArgentina,
  normalizarPatente,
  patenteValida,
  puedeEximirVtv,
} from "../documentacionChofer";

const HOY = "2026-12-22";
const FOTO = "data:image/jpeg;base64,AAAA";

describe("documentación del chofer (app)", () => {
  test("categorías de licencia según el vehículo", () => {
    expect(categoriasPara("moto")).toEqual(["A"]);
    expect(categoriasPara("camion")).not.toContain("B1");
    expect(categoriaHabilita("furgon", "C1")).toBe(true);
    expect(categoriaHabilita("moto", "B1")).toBe(false);
    expect(categoriasPara(null)).toHaveLength(11);
  });

  test("patentes y fechas", () => {
    expect(normalizarPatente("ab-123 cd")).toBe("AB123CD");
    expect(patenteValida("AB123CD")).toBe(true);
    expect(patenteValida("123ABC")).toBe(true);
    expect(patenteValida("AB12C")).toBe(false);
    expect(formatearFecha("01022027")).toBe("01/02/2027");
    expect(formatearFecha("0102")).toBe("01/02");
    expect(fechaIso("01/02/2027")).toBe("2027-02-01");
    expect(fechaIso("31/02/2027")).toBeNull();
    expect(fechaLegible("2027-02-01")).toBe("01/02/2027");
    expect(hoyArgentina(new Date("2026-12-23T02:00:00Z"))).toBe("2026-12-22");
  });

  test("la VTV se exime solo a un vehículo de hasta 3 años", () => {
    expect(puedeEximirVtv(2023, HOY)).toBe(true);
    expect(puedeEximirVtv(2022, HOY)).toBe(false);
    expect(puedeEximirVtv(null, HOY)).toBe(false);
  });

  test("licencia: categoría que habilite, vigente y con foto", () => {
    const ctx = { vehiculoId: "moto", hoy: HOY };
    expect(errorDelDocumento("licencia", {}, ctx)).toMatch(/categoría/);
    expect(errorDelDocumento("licencia", { categoria: "B1" }, ctx)).toMatch(/clase A/);
    expect(errorDelDocumento("licencia", { categoria: "A", vence: "10/10/2026" }, ctx)).toMatch(/vencido/);
    expect(errorDelDocumento("licencia", { categoria: "A", vence: "10/10/2027" }, ctx)).toMatch(/foto/);
    expect(errorDelDocumento("licencia", { categoria: "A", vence: "10/10/2027", fotoBase64: FOTO }, ctx)).toBeNull();
  });

  test("cédula, seguro, antecedentes y ARCA", () => {
    const ctx = { hoy: HOY };
    expect(errorDelDocumento("cedula", { patente: "XX" }, ctx)).toMatch(/patente/);
    expect(errorDelDocumento("cedula", { patente: "AB123CD", marcaModelo: "Fiat Fiorino", anio: "1970" }, ctx)).toMatch(/año/);
    expect(errorDelDocumento("seguro", { aseguradora: "La Caja", poliza: "123", vence: "01/01/2028" }, ctx)).toMatch(/uso comercial/);
    expect(errorDelDocumento("antecedentes", { emitido: "01/08/2026", fotoBase64: FOTO }, ctx)).toMatch(/90 días/);
    expect(errorDelDocumento("antecedentes", { emitido: "01/12/2026", fotoBase64: FOTO }, ctx)).toBeNull();
    expect(errorDelDocumento("arca", { cuit: "20123456780", condicion: "monotributo", fotoBase64: FOTO }, ctx)).toMatch(/CUIT/);
    expect(errorDelDocumento("vtv", { exenta: true }, { ...ctx, anioVehiculo: 2025 })).toBeNull();
    expect(errorDelDocumento("vtv", { exenta: true }, { ...ctx, anioVehiculo: 2015 })).toMatch(/ya tiene que tener/);
  });

  test("arma el cuerpo que espera la API", () => {
    expect(cuerpoDelDocumento("licencia", { categoria: "B1", vence: "01/02/2027", fotoBase64: FOTO }))
      .toEqual({ categoria: "B1", venceEn: "2027-02-01", fotoBase64: FOTO });
    expect(cuerpoDelDocumento("cedula", { patente: "ab 123 cd", marcaModelo: " Kangoo ", anio: "2020", fotoBase64: FOTO }))
      .toEqual({ patente: "AB123CD", marcaModelo: "Kangoo", anio: 2020, fotoBase64: FOTO });
    expect(cuerpoDelDocumento("vtv", { exenta: true, fotoBase64: FOTO })).toEqual({ exenta: true });
    expect(cuerpoDelDocumento("arca", { cuit: "20-12345678-6", condicion: "monotributo", fotoBase64: FOTO }))
      .toEqual({ cuit: "20123456786", condicion: "monotributo", fotoBase64: FOTO });
  });
});
