import React from "react";
import { Dimensions, Platform, Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { auditarContraste } from "../../__pruebas__/contraste";
import { plans } from "../../constants/contenidoInicio";
import { ComparadorPlanes } from "../inicio/SeccionPlanes";
import AppShell from "../AppShell";
import { TarjetaInformacion } from "../perfil/Tarjetas";
import { planActual, PlanUsuario } from "../PlanUsuario";

let mockTema = "oscuro";
const mockCliente = { id: 1, usuario: "prueba", rol: "cliente", nombreCompleto: "Persona de prueba", telefono: null, email: null, chofer: null } as const;
jest.mock("../../hooks/usePreferencias", () => ({ usePreferencias: () => ({ tema: mockTema }) }));
jest.mock("../../hooks/useMovimientoReducido", () => ({ useMovimientoReducido: () => true }));
jest.mock("../../services/api", () => ({ obtenerUsuarioSesion: () => mockCliente }));
jest.mock("../../services/authService", () => ({ obtenerUsuarioSesion: () => mockCliente }));
jest.mock("../Campana", () => () => null);
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 24, bottom: 20, left: 0, right: 0 }) }));

afterEach(() => jest.restoreAllMocks());

test.each([360, 390, 768, 932, 1024, 1440, 1920])("accesos al comparador con ancho %i", async width => {
  const height = width === 932 ? 430 : 800;
  jest.spyOn(Dimensions, "get").mockReturnValue({ width, height, fontScale: 1, scale: 1 });
  const navigation = { navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => false };
  const panel = await render(<AppShell route={{ name: "Home" }} navigation={navigation}><Text>Panel</Text></AppShell>);
  if (width >= 1024) {
    await fireEvent.press(screen.getByText("FREE"));
    expect(screen.getByText("TU PLAN ACTUAL")).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText("Cerrar comparador de planes"));
    expect(screen.queryByText("TU PLAN ACTUAL")).toBeNull();
    expect(navigation.navigate).not.toHaveBeenCalled();
  } else {
    expect(screen.queryByText("FREE")).toBeNull();
  }
  await panel.unmount();
  const props = { nombre: mockCliente.nombreCompleto, usuario: mockCliente.usuario, rolVisible: "Cliente",
    miembroDesde: null, onEditar: jest.fn(), onSoporte: jest.fn() };
  const perfil = await render(<TarjetaInformacion {...props} perfil={null} cargando />);
  expect(screen.queryByText("Ver planes")).toBeNull();
  await perfil.rerender(<TarjetaInformacion {...props} perfil={null} cargando={false} />);
  expect(screen.queryByText("Ver planes")).toBeNull();
  await perfil.rerender(<TarjetaInformacion {...props} perfil={mockCliente} cargando={false} />);
  expect(screen.getByText("PLAN FREE")).toBeOnTheScreen();
  await fireEvent.press(screen.getByText("Ver planes"));
  expect(screen.getByRole("button", { name: "Plan actual" })).toBeDisabled();
  expect(plans).toHaveLength(4);
  const medidas = new Map([[360, 328], [390, 358], [768, 328], [932, 442], [1024, 456], [1440, 283], [1920, 283]]);
  for (const plan of plans) {
    expect(screen.getByTestId(`plan-${plan.name}`)).toHaveStyle({ flexBasis: medidas.get(width) });
    expect(screen.getByText(plan.description)).toBeOnTheScreen();
    expect(screen.getAllByText(plan.price).length).toBeGreaterThan(0);
  }
});

test("solo clientes con información disponible ven un plan", () => {
  for (const rol of ["admin", "chofer", "soporte", undefined] as const) expect(planActual(rol)).toBeNull();
  expect(planActual("cliente", "error")).toBeNull();
  expect(planActual("cliente", "cargando")).toBeNull();
  expect(planActual("cliente")).toBe("Free");
  expect(planActual("cliente", "Pyme")).toBe("Pyme");
});

test.each(["claro", "oscuro"])("Plus actual reemplaza la recomendación en modo %s", async tema => {
  mockTema = tema;
  await render(<PlanUsuario plan="Plus" perfil />);
  await fireEvent.press(screen.getByText("PLAN PLUS"));
  expect(screen.queryByText("Recomendado")).toBeNull();
  expect(screen.getAllByText("TU PLAN ACTUAL")).toHaveLength(1);
  expect(screen.getAllByText("Próximamente")).toHaveLength(3);
  expect(auditarContraste(screen.root as never, tema === "claro" ? "#FFFFFF" : "#202020")).toEqual([]);
});

test("el mouse destaca una sola tarjeta y el toque no deja el resto atenuado", async () => {
  jest.replaceProperty(Platform, "OS", "web");
  await render(<ComparadorPlanes ancho={1180} escala={1} actual="Free" />);
  const free = screen.getByTestId("plan-Free");
  const plus = screen.getByTestId("plan-Plus");
  const mouse = { nativeEvent: { pointerType: "mouse" } };
  function verificarSombras(activo?: string) {
    for (const plan of plans) {
      const opacity = activo && plan.name !== activo ? 0.12 : 0;
      expect(screen.getByTestId(`sombra-${plan.name}`)).toHaveStyle({ opacity });
    }
  }
  verificarSombras();
  await fireEvent(free, "pointerEnter", mouse);
  verificarSombras("Free");
  await fireEvent(plus, "pointerEnter", mouse);
  verificarSombras("Plus");
  await fireEvent(plus, "pointerLeave");
  await fireEvent(free, "pointerEnter", { nativeEvent: { pointerType: "touch" } });
  verificarSombras();
  expect(screen.getByText("TU PLAN ACTUAL")).toBeOnTheScreen();
});
