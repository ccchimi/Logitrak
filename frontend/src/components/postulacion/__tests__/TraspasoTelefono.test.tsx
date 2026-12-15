import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import TraspasoTelefono from '../TraspasoTelefono';
import { cancelarTraspaso, consultarTraspaso, crearTraspaso, escucharTraspaso } from '../../../services/traspasoIdentidadService';

jest.mock('../../../services/traspasoIdentidadService', () => ({
    crearTraspaso: jest.fn(),
    consultarTraspaso: jest.fn(),
    cancelarTraspaso: jest.fn(),
    escucharTraspaso: jest.fn(),
}));

const PDF417 = '00123456789@PEREZ@JUAN@M@30111222@A@01/01/1990@01/01/2020';
const crear = crearTraspaso as jest.Mock;
const consultar = consultarTraspaso as jest.Mock;
let avisar: () => void = () => undefined;

beforeEach(() => {
    jest.clearAllMocks();
    crear.mockResolvedValue({
        exito: true,
        traspaso: {
            id: 7,
            expiraEn: new Date(Date.now() + 15 * 60_000).toISOString(),
            enlace: 'https://x/?escanear=abc',
            qr: 'data:image/png;base64,AAAA',
        },
    });
    (escucharTraspaso as jest.Mock).mockImplementation(async (_id: number, alCambiar: () => void) => {
        avisar = alCambiar;
        return { cerrar: jest.fn() };
    });
});

const props = { nombreCompleto: 'Juan Perez', dni: '30111222', urlBase: 'https://ccchimi.github.io/Logitrak/' };
const QR = 'Código QR para abrir la verificación en el teléfono';

describe('TraspasoTelefono (pendiente #3)', () => {
    test('muestra el QR, sigue al teléfono y entrega el resultado a la postulación', async () => {
        const onCompletar = jest.fn();
        await render(<TraspasoTelefono visible {...props} onCancelar={jest.fn()} onCompletar={onCompletar} />);

        expect(await screen.findByLabelText(QR)).toBeOnTheScreen();
        expect(crear).toHaveBeenCalledWith({ nombreCompleto: 'Juan Perez', dni: '30111222' }, props.urlBase);
        expect(screen.getByText(/Escaneá el código con la cámara del teléfono/)).toBeOnTheScreen();

        consultar.mockResolvedValueOnce({ exito: true, estado: 'abierto' });
        await avisar();
        expect(await screen.findByText(/Seguí en el teléfono/)).toBeOnTheScreen();

        consultar.mockResolvedValueOnce({
            exito: true,
            estado: 'completado',
            resultado: { dniEscaneado: PDF417, selfieBase64: 'selfie', dniFrenteBase64: null, livenessOk: false },
        });
        await avisar();
        await screen.findByText(/Listo, recibimos/);
        expect(onCompletar).toHaveBeenCalledWith(expect.objectContaining({ dniEscaneado: PDF417, selfieBase64: 'selfie' }));
    });

    test('si el código vence, ofrece generar otro', async () => {
        await render(<TraspasoTelefono visible {...props} onCancelar={jest.fn()} onCompletar={jest.fn()} />);
        await screen.findByLabelText(QR);
        consultar.mockResolvedValueOnce({ exito: true, estado: 'vencido' });
        await avisar();

        expect(await screen.findByText(/El código venció/)).toBeOnTheScreen();
        await fireEvent.press(screen.getByRole('button', { name: 'Generar otro código' }));
        expect(crear).toHaveBeenCalledTimes(2);
    });

    test('cancelar avisa al servidor para que el código no sirva más', async () => {
        const onCancelar = jest.fn();
        await render(<TraspasoTelefono visible {...props} onCancelar={onCancelar} onCompletar={jest.fn()} />);
        await screen.findByLabelText(QR);
        await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

        expect(cancelarTraspaso).toHaveBeenCalledWith(7);
        expect(onCancelar).toHaveBeenCalled();
    });
});

test('no confirma la recepción si el resultado ya se consumió o falta', async () => {
    const completar = jest.fn();
    await render(<TraspasoTelefono visible {...props} onCancelar={jest.fn()} onCompletar={completar} />);
    await screen.findByLabelText(QR);
    consultar.mockResolvedValueOnce({ exito: true, estado: 'completado', resultado: null });
    await avisar();
    expect(await screen.findByRole('alert')).toHaveTextContent(/procesar/);
    expect(screen.queryByLabelText(QR)).toBeNull();
    expect(completar).not.toHaveBeenCalled();
});

test('evita consultas simultáneas y se recupera después de perder la conexión', async () => {
    await render(<TraspasoTelefono visible {...props} onCancelar={jest.fn()} onCompletar={jest.fn()} />);
    await screen.findByLabelText(QR);
    consultar.mockResolvedValueOnce({ exito: false, error: 'Sin conexión.' });
    await Promise.all([avisar(), avisar()]);
    expect(consultar).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('alert')).toHaveTextContent(/Sin conexión/);
    consultar.mockResolvedValueOnce({ exito: true, estado: 'abierto' });
    await avisar();
    expect(await screen.findByText(/Enlace abierto/)).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
});
