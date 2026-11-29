import { enterEnvia } from "../teclado";

describe("Enter envía en los chats de la web", () => {
  const evento = (key: string, shiftKey = false) => ({ nativeEvent: { key, shiftKey }, preventDefault: jest.fn() });

  test("en la web, Enter envía y evita el salto de línea", () => {
    const enviar = jest.fn();
    const e = evento("Enter");
    enterEnvia(e, enviar, "web");
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(e.preventDefault).toHaveBeenCalled();
  });

  test("Shift+Enter, otras teclas o el teléfono no envían", () => {
    const enviar = jest.fn();
    enterEnvia(evento("Enter", true), enviar, "web");
    enterEnvia(evento("a"), enviar, "web");
    enterEnvia(evento("Enter"), enviar, "android");
    expect(enviar).not.toHaveBeenCalled();
  });
});
