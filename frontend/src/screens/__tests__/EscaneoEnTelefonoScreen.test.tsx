import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import EscaneoEnTelefonoScreen from '../EscaneoEnTelefonoScreen';
import { abrirTraspaso, enviarResultadoTraspaso } from '../../services/traspasoIdentidadService';

jest.mock('../../services/traspasoIdentidadService', () => ({ abrirTraspaso: jest.fn(), enviarResultadoTraspaso: jest.fn() }));
// La cámara no existe en las pruebas: el escáner se reemplaza por un botón que
// devuelve un escaneo hecho con los datos que recibió.
jest.mock('../../components/EscanerIdentidad', () => {
    const { Text: Texto, TouchableOpacity: Tocable } = require('react-native');
    return function EscanerFalso(p: { visible: boolean; dni: string; onCompletar: (r: unknown) => void }) {
        if (!p.visible) return null;
        const resultado = { dniEscaneado: `PDF-${p.dni}`, datos: {}, selfieBase64: 's', dniFrenteBase64: 'f', livenessOk: false };
        return (
            <Tocable accessibilityRole="button" onPress={() => p.onCompletar(resultado)}>
                <Texto>Escaneo terminado</Texto>
            </Tocable>
        );
    };
});

const abrir = abrirTraspaso as jest.Mock;
const enviar = enviarResultadoTraspaso as jest.Mock;
const CODIGO = 'c'.repeat(43);

beforeEach(() => jest.clearAllMocks());

describe('EscaneoEnTelefonoScreen (pendiente #3)', () => {
    test('abre el código, escanea con los datos de la computadora y le manda el resultado', async () => {
        abrir.mockResolvedValue({ exito: true, nombreCompleto: 'Juan Perez', dni: '30111222' });
        enviar.mockResolvedValue({ exito: true, mensaje: 'Listo. Volvé a la computadora para terminar la postulación.' });
        await render(<EscaneoEnTelefonoScreen codigo={CODIGO} />);

        expect(await screen.findByText(/Para la postulación de Juan Perez/)).toBeOnTheScreen();
        await fireEvent.press(screen.getByRole('button', { name: /Empezar/ }));
        await fireEvent.press(screen.getByRole('button', { name: 'Escaneo terminado' }));

        expect(abrir).toHaveBeenCalledWith(CODIGO);
        expect(enviar).toHaveBeenCalledWith(CODIGO, { dniEscaneado: 'PDF-30111222', selfieBase64: 's', dniFrenteBase64: 'f', livenessOk: false });
        expect(await screen.findByText('Listo. Volvé a la computadora para terminar la postulación.')).toBeOnTheScreen();
    });

    test('con un código vencido explica qué hacer', async () => {
        abrir.mockResolvedValue({ exito: false, error: 'El código venció o ya se usó. Generá uno nuevo en la computadora.' });
        await render(<EscaneoEnTelefonoScreen codigo={CODIGO} />);
        expect(await screen.findByRole('alert')).toHaveTextContent(/venció/);
        expect(screen.queryByRole('button', { name: /Empezar/ })).toBeNull();
    });

    test('si falla el envío, avisa y deja reintentar', async () => {
        abrir.mockResolvedValue({ exito: true, nombreCompleto: 'Juan Perez', dni: '30111222' });
        enviar.mockResolvedValue({ exito: false, error: 'No pudimos conectar con el servidor.' });
        await render(<EscaneoEnTelefonoScreen codigo={CODIGO} />);
        await fireEvent.press(await screen.findByRole('button', { name: /Empezar/ }));
        await fireEvent.press(screen.getByRole('button', { name: 'Escaneo terminado' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos conectar con el servidor.');
        expect(screen.getByRole('button', { name: /Empezar/ })).toBeEnabled();
    });
});

test('al perder la conexión permite reenviar las mismas capturas sin alterar la prueba de vida', async () => {
    abrir.mockResolvedValue({ exito: true, nombreCompleto: 'Juan Perez', dni: '30111222' });
    enviar.mockResolvedValueOnce({ exito: false, error: 'Verificá tu conexión.' })
        .mockResolvedValueOnce({ exito: false, error: 'El código venció o ya se usó.' });
    await render(<EscaneoEnTelefonoScreen codigo={CODIGO} />);
    await fireEvent.press(await screen.findByText('Empezar'));
    await fireEvent.press(screen.getByText('Escaneo terminado'));
    await fireEvent.press(await screen.findByText('Reintentar envío'));
    expect(enviar).toHaveBeenCalledTimes(2);
    expect(enviar.mock.calls[1]).toEqual(enviar.mock.calls[0]);
    expect(await screen.findByRole('alert')).toHaveTextContent(/venció/);
    expect(screen.queryByText('Reintentar envío')).toBeNull();
    expect(screen.queryByText(/Empezar/)).toBeNull();
});

test('permite reabrir el enlace si falla la primera consulta', async () => {
    abrir.mockResolvedValueOnce({ exito: false, error: 'Sin conexión.' })
        .mockResolvedValueOnce({ exito: true, nombreCompleto: 'Juan Perez', dni: '30111222', expiraEn: '2030-01-01T15:30:00Z' });
    await render(<EscaneoEnTelefonoScreen codigo={CODIGO} />);
    await fireEvent.press(await screen.findByText('Reintentar conexión'));
    expect(await screen.findByText(/El código vence a las/)).toBeOnTheScreen();
    expect(abrir).toHaveBeenCalledTimes(2);
});
