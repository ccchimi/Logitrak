import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Arrepentimiento } from '../ArrepentimientoScreen';
import { DocumentoLegal } from '../DocumentoLegalScreen';
import { enviarArrepentimiento } from '../../services/legalService';
import { DOCUMENTOS_LEGALES } from '../../constants/legal';

jest.mock('../../services/legalService', () => ({ enviarArrepentimiento: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const enviar = enviarArrepentimiento as jest.Mock;

beforeEach(() => jest.clearAllMocks());

describe('Botón de arrepentimiento', () => {
    test('manda el pedido sin sesión y muestra el código', async () => {
        enviar.mockResolvedValue({ exito: true, codigo: 'ARR-2026-000001', mensaje: 'Recibimos tu pedido.' });
        await render(<Arrepentimiento alVolver={jest.fn()} />);

        await fireEvent.changeText(screen.getByLabelText(/^Nombre y apellido/), ' Laura Méndez ');
        await fireEvent.changeText(screen.getByLabelText(/^Email o teléfono/), 'laura@mail.com');
        await fireEvent.changeText(screen.getByLabelText('Código del envío'), 'trk-2026-000123');
        await fireEvent.press(screen.getByRole('button', { name: 'Enviar pedido' }));

        expect(enviar).toHaveBeenCalledWith({
            nombre: 'Laura Méndez',
            contacto: 'laura@mail.com',
            codigoEnvio: 'TRK-2026-000123',
            detalle: undefined,
        });
        expect(await screen.findByText('ARR-2026-000001')).toBeOnTheScreen();
    });

    test('con datos incompletos no manda nada y dice qué falta', async () => {
        await render(<Arrepentimiento alVolver={jest.fn()} />);
        await fireEvent.changeText(screen.getByLabelText('Código del envío'), '123');
        await fireEvent.press(screen.getByRole('button', { name: 'Enviar pedido' }));

        expect(enviar).not.toHaveBeenCalled();
        expect(screen.getByText('Ingresá tu nombre y apellido.')).toBeOnTheScreen();
        expect(screen.getByText('Dejanos un email o un teléfono para contactarte.')).toBeOnTheScreen();
        expect(screen.getByText('El código del envío tiene la forma TRK-2026-000123.')).toBeOnTheScreen();
    });

    test('si el servidor falla, muestra el error', async () => {
        enviar.mockResolvedValue({ exito: false, error: 'Ya enviaste varios pedidos desde esta red.' });
        await render(<Arrepentimiento alVolver={jest.fn()} />);
        await fireEvent.changeText(screen.getByLabelText(/^Nombre y apellido/), 'Laura Méndez');
        await fireEvent.changeText(screen.getByLabelText(/^Email o teléfono/), '11 5555-0000');
        await fireEvent.press(screen.getByRole('button', { name: 'Enviar pedido' }));
        expect(await screen.findByRole('alert')).toHaveTextContent(/Ya enviaste varios pedidos/);
    });
});

describe('Documentos legales', () => {
    test.each(['terminos', 'privacidad', 'eliminar-cuenta'] as const)('%s muestra todas sus secciones', async (clave) => {
        const volver = jest.fn();
        await render(<DocumentoLegal documento={clave} alVolver={volver} />);
        for (const s of DOCUMENTOS_LEGALES[clave].secciones) expect(screen.getByText(s.titulo)).toBeOnTheScreen();
        await fireEvent.press(screen.getByRole('button', { name: 'Volver' }));
        expect(volver).toHaveBeenCalled();
    });

    test('la página para eliminar la cuenta lleva a iniciar sesión', async () => {
        const iniciar = jest.fn();
        await render(<DocumentoLegal documento="eliminar-cuenta" alVolver={jest.fn()} alIniciarSesion={iniciar} />);
        await fireEvent.press(screen.getByRole('button', { name: 'Iniciar sesión para eliminarla' }));
        expect(iniciar).toHaveBeenCalled();
    });

    test('ningún texto legal queda con datos sin completar', () => {
        const todo = Object.values(DOCUMENTOS_LEGALES)
            .flatMap((d) => d.secciones.flatMap((s) => s.parrafos))
            .join(' ');
        expect(todo.toLowerCase()).not.toContain('a completar]');
        expect(todo).toMatch(/sin sociedad constituida/);
    });

    test('los términos explican el derecho de arrepentimiento', () => {
        const textos = DOCUMENTOS_LEGALES.terminos.secciones.flatMap((s) => s.parrafos).join(' ');
        expect(textos).toMatch(/10 días corridos/);
        expect(textos).toMatch(/Botón de arrepentimiento/);
    });
});
