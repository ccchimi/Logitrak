import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import PagoScreen from '../PagoScreen';
import { pagarConTarjeta } from '../../services/pagosService';

jest.mock('../../services/pagosService', () => ({
    iniciarCheckout: jest.fn(),
    pagarConTarjeta: jest.fn(),
    confirmarPagoSandbox: jest.fn(),
    obtenerPago: jest.fn(),
}));
jest.mock('../../services/enviosService', () => ({ obtenerEnvio: jest.fn().mockResolvedValue(null) }));
jest.mock('../../services/cuponesService', () => ({ listarCupones: jest.fn().mockResolvedValue([]) }));

const pagar = pagarConTarjeta as jest.Mock;
const ruta = { params: { envioCodigo: 'ENV-1', monto: 9000 } };

async function abrirFormulario() {
    await render(<PagoScreen navigation={{ goBack: jest.fn(), replace: jest.fn() }} route={ruta} />);
    await fireEvent.press(await screen.findByText('Tarjeta de débito/crédito'));
}

beforeEach(() => jest.clearAllMocks());

describe('PagoScreen: tarjeta (US-03)', () => {
    test('marca el número inválido al terminar de escribirlo, sin mostrar los dígitos', async () => {
        await abrirFormulario();
        await fireEvent.changeText(screen.getByLabelText('Número de tarjeta'), '4509953566233705');

        const aviso = await screen.findByRole('alert');
        expect(aviso).toHaveTextContent(/El número no es válido/);
        expect(aviso).not.toHaveTextContent(/\d{4}/);
    });

    test('al pagar con datos incompletos dice qué revisar y no manda el pago', async () => {
        await abrirFormulario();
        await fireEvent.changeText(screen.getByLabelText('Número de tarjeta'), '45099535');
        await fireEvent.press(screen.getByText(/^Pagar /));

        expect(await screen.findByText('Revisá el número, el titular, el vencimiento y el código de seguridad.')).toBeOnTheScreen();
        expect(screen.getByText('Al número le faltan dígitos.')).toBeOnTheScreen();
        expect(pagar).not.toHaveBeenCalled();
    });

    test('con la tarjeta bien cargada manda el pago', async () => {
        pagar.mockResolvedValue({ aprobado: false, motivo: 'Fondos insuficientes.' });
        await abrirFormulario();
        await fireEvent.changeText(screen.getByLabelText('Número de tarjeta'), '4509953566233704');
        await fireEvent.changeText(screen.getByLabelText('Titular'), 'APRO');
        await fireEvent.changeText(screen.getByLabelText('Vencimiento'), '1130');
        await fireEvent.changeText(screen.getByLabelText('Código de seguridad'), '123');
        await fireEvent.press(screen.getByText(/^Pagar /));

        expect(screen.queryByRole('alert')).toBeNull();
        expect(pagar).toHaveBeenCalledWith(
            'ENV-1',
            { numero: '4509 9535 6623 3704', titular: 'APRO', vencimiento: '11/30', cvv: '123', cuotas: 1 },
            undefined,
        );
    });
});
