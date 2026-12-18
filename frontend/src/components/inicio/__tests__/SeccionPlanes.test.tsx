import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import SeccionPlanes from "../SeccionPlanes";

jest.mock("../../../hooks/usePreferencias", () => ({ usePreferencias: () => ({ tema: "oscuro" }) }));
jest.mock("../../../hooks/useMovimientoReducido", () => ({ useMovimientoReducido: () => true }));

test("solo Free permite iniciar el registro", async () => {
  const registro = jest.fn();
  await render(
    <SeccionPlanes isMobile={false} sectionRef={null} ancho={1180} escala={1} onRegistro={registro} />
  );
  expect(screen.getAllByRole("button")).toHaveLength(4);
  for (const nombre of ["Elegir Plus", "Elegir Pyme", "Contactar con ventas"]) {
    const boton = screen.getByRole("button", { name: nombre + ", próximamente" });
    expect(boton).toBeDisabled();
    await fireEvent.press(boton);
  }
  expect(registro).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole("button", { name: "Empezar gratis" }));
  expect(registro).toHaveBeenCalledTimes(1);
});

test("los cupos se expresan en cotizaciones y el envío se cobra aparte", async () => {
  await render(
    <SeccionPlanes isMobile sectionRef={null} ancho={320} escala={2} onRegistro={jest.fn()} />
  );
  for (const cantidad of [5, 15, 110]) {
    expect(screen.getByText(`Hasta ${cantidad} cotizaciones por día.`)).toBeOnTheScreen();
  }
  expect(screen.getByText(/no incluyen el costo de los envíos/)).toBeOnTheScreen();
  expect(screen.getByText(/sujetos a disponibilidad operativa/)).toBeOnTheScreen();
});
