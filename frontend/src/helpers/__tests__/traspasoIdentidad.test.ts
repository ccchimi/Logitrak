import { codigoDeEscaneo, escaneoDesdeTraspaso, textoDelEstado, urlBaseDeLaApp } from "../traspasoIdentidad";

const PDF417 = "00123456789@PEREZ@JUAN@M@30111222@A@01/01/1990@01/01/2020";
const CODIGO = "aB3_-".repeat(8);

describe("Escaneo del DNI desde el teléfono (pendiente #3)", () => {
  test("la dirección de la Web App, sin código ni ancla", () => {
    expect(urlBaseDeLaApp({ origin: "https://ccchimi.github.io", pathname: "/Logitrak/" })).toBe(
      "https://ccchimi.github.io/Logitrak/",
    );
  });

  test("reconoce el código del QR y descarta lo que no lo es", () => {
    expect(codigoDeEscaneo(`?escanear=${CODIGO}`)).toBe(CODIGO);
    expect(codigoDeEscaneo(`?x=1&escanear=${CODIGO}`)).toBe(CODIGO);
    expect(codigoDeEscaneo("")).toBeNull();
    expect(codigoDeEscaneo("?escanear=corto")).toBeNull();
    expect(codigoDeEscaneo("?escanear=<script>alert(1)</script>xxxxxxxxxxxx")).toBeNull();
  });

  test("le dice a la computadora en qué va el teléfono", () => {
    expect(textoDelEstado("pendiente")).toMatch(/cámara del teléfono/);
    expect(textoDelEstado("abierto")).toMatch(/Seguí en el teléfono/);
    expect(textoDelEstado("completado")).toMatch(/Listo/);
    expect(textoDelEstado("vencido")).toMatch(/venció/);
    expect(textoDelEstado("cancelado")).toMatch(/ya no sirve/);
  });

  test("arma el resultado de la postulación a partir de lo que mandó el teléfono", () => {
    const r = escaneoDesdeTraspaso({ dniEscaneado: PDF417, selfieBase64: "s", dniFrenteBase64: null, livenessOk: false });
    expect(r).toMatchObject({ dniEscaneado: PDF417, selfieBase64: "s", dniFrenteBase64: null, livenessOk: false });
    expect(r?.datos.dni).toBe("30111222");
    expect(
      escaneoDesdeTraspaso({ dniEscaneado: "cualquier cosa", selfieBase64: null, dniFrenteBase64: null, livenessOk: true }),
    ).toBeNull();
  });
});
