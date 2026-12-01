import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import RegistroScreen from '../RegistroScreen';
import { registrarUsuario } from '../../services/authService';
import { VERSION_LEGAL } from '../../constants/legal';

jest.mock('../../services/authService', () => ({ registrarUsuario: jest.fn() }));
jest.mock('../../components/AuthFrame', () => ({ children }: { children: React.ReactNode }) => children);

const registrar = registrarUsuario as jest.Mock;

beforeEach(() => jest.clearAllMocks());

async function completar() {
    await fireEvent.changeText(screen.getByLabelText('Nombre completo'), 'Laura Méndez');
    await fireEvent.changeText(screen.getByLabelText('Usuario / Legajo'), 'lmendez');
    await fireEvent.changeText(screen.getByLabelText('Contraseña'), 'clave-segura');
    await fireEvent.changeText(screen.getByLabelText('Confirmar contraseña'), 'clave-segura');
}

describe('RegistroScreen: términos y privacidad', () => {
    test('sin aceptar los términos no crea la cuenta', async () => {
        await render(<RegistroScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() }} />);
        await completar();
        await fireEvent.press(screen.getByText('Crear cuenta'));

        expect(await screen.findByRole('alert')).toHaveTextContent(/aceptar los términos/);
        expect(registrar).not.toHaveBeenCalled();
    });

    test('al aceptar, manda la versión de los términos que se mostró', async () => {
        registrar.mockResolvedValue({ exito: true, mensaje: 'Cuenta creada.' });
        await render(<RegistroScreen navigation={{ navigate: jest.fn(), goBack: jest.fn() }} />);
        await completar();
        const casilla = screen.getByRole('checkbox');
        expect(casilla).not.toBeChecked();
        await fireEvent.press(casilla);
        expect(screen.getByRole('checkbox')).toBeChecked();
        await fireEvent.press(screen.getByText('Crear cuenta'));

        expect(registrar).toHaveBeenCalledWith(
            expect.objectContaining({ usuario: 'lmendez', aceptaTerminos: true, versionTerminos: VERSION_LEGAL })
        );
    });

    test('los enlaces abren cada documento', async () => {
        const navigate = jest.fn();
        await render(<RegistroScreen navigation={{ navigate, goBack: jest.fn() }} />);
        await fireEvent.press(screen.getByText('términos y condiciones'));
        await fireEvent.press(screen.getByText('política de privacidad'));
        expect(navigate).toHaveBeenNthCalledWith(1, 'Legal', { documento: 'terminos' });
        expect(navigate).toHaveBeenNthCalledWith(2, 'Legal', { documento: 'privacidad' });
    });
});
