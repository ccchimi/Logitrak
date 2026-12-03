import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import AvisoTerminos, { faltaAceptar } from '../legal/AvisoTerminos';
import { VERSION_LEGAL } from '../../constants/legal';
import { aceptarTerminosVigentes } from '../../services/legalService';
import type { UsuarioSesion } from '../../services/api';

let mockUsuario: UsuarioSesion | null = null;
let mockAvisar: ((u: UsuarioSesion | null) => void) | null = null;

jest.mock('../../services/api', () => ({
    obtenerUsuarioSesion: () => mockUsuario,
    escucharUsuarioSesion: (f: (u: UsuarioSesion | null) => void) => {
        mockAvisar = f;
        return () => undefined;
    },
}));
jest.mock('../../services/legalService', () => ({ aceptarTerminosVigentes: jest.fn() }));

const aceptar = aceptarTerminosVigentes as jest.Mock;
const cliente = (terminosVersion: string | null): UsuarioSesion => ({
    id: 1,
    usuario: 'ana',
    rol: 'cliente',
    nombreCompleto: 'Ana',
    chofer: null,
    terminosVersion,
});

beforeEach(() => {
    jest.clearAllMocks();
    mockUsuario = null;
});

describe('AvisoTerminos', () => {
    test('solo lo ven clientes y choferes sin la versión vigente', () => {
        expect(faltaAceptar(null)).toBe(false);
        expect(faltaAceptar(cliente(null))).toBe(true);
        expect(faltaAceptar(cliente('2020-01-01'))).toBe(true);
        expect(faltaAceptar(cliente(VERSION_LEGAL))).toBe(false);
        expect(faltaAceptar({ ...cliente(null), rol: 'admin' })).toBe(false);
    });

    test('pide aceptar y, al aceptar, guarda la versión vigente', async () => {
        mockUsuario = cliente(null);
        aceptar.mockResolvedValue({ exito: true });
        await render(<AvisoTerminos alAbrir={jest.fn()} alCerrarSesion={jest.fn()} />);

        expect(screen.getByRole('button', { name: 'Aceptar y seguir' })).toBeDisabled();
        await fireEvent.press(screen.getByRole('checkbox'));
        await fireEvent.press(screen.getByRole('button', { name: 'Aceptar y seguir' }));
        expect(aceptar).toHaveBeenCalledWith(VERSION_LEGAL);

        // Cuando la sesión trae la versión nueva, el aviso desaparece.
        await act(() => mockAvisar?.(cliente(VERSION_LEGAL)));
        expect(screen.queryByText('Términos y privacidad')).toBeNull();
    });

    test('quien no quiere aceptar puede cerrar la sesión', async () => {
        mockUsuario = cliente('2020-01-01');
        const salir = jest.fn();
        await render(<AvisoTerminos alAbrir={jest.fn()} alCerrarSesion={salir} />);
        expect(screen.getByText('Actualizamos los términos')).toBeOnTheScreen();
        await fireEvent.press(screen.getByRole('button', { name: 'Ahora no, cerrar sesión' }));
        expect(salir).toHaveBeenCalled();
    });

    test('con la sesión al día no muestra nada', async () => {
        mockUsuario = cliente(VERSION_LEGAL);
        await render(<AvisoTerminos alAbrir={jest.fn()} alCerrarSesion={jest.fn()} />);
        expect(screen.queryByRole('button', { name: 'Aceptar y seguir' })).toBeNull();
    });
});
