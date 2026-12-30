import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { obtenerEnvio } from '../../services/enviosService';
import { TarjetaPin } from '../../components/envio/DatosDelEnvio';
import PagoScreen from '../PagoScreen';
import { pagarConTarjeta } from '../../services/pagosService';

jest.mock('../../services/pagosService', () => ({
    iniciarCheckout: jest.fn(),
    pagarConTarjeta: jest.fn(),
    confirmarPagoSandbox: jest.fn(),
    obtenerPago: jest.fn(),
}));
jest.mock('../../services/enviosService', () => ({ obtenerEnvio: jest.fn().mockResolvedValue({
    envio: { codigo: 'ENV-1', precio: 9000, estado: 'pendiente', estadoPago: 'pendiente' }, pagos: [],
}) }));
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

describe('Estado del envío antes de pagar', () => {
    const envio = { codigo: 'ENV-1', precio: 9000, estado: 'pendiente', estadoPago: 'pendiente' };

    test('si venció solo permite volver a cotizar', async () => {
        (obtenerEnvio as jest.Mock).mockResolvedValueOnce({
            envio: { ...envio, pagoVenceEn: new Date(Date.now() - 1000).toISOString() }, pagos: [],
        });
        const replace = jest.fn();
        await render(<PagoScreen navigation={{ replace }} route={ruta} />);
        await fireEvent.press(await screen.findByText('Cotizar de nuevo'));
        expect(replace).toHaveBeenCalledWith('SolicitudEnvio');
        expect(screen.queryByText('Mercado Pago')).toBeNull();
    });

    test('sin chofer permite actualizar y muestra los métodos al recuperar disponibilidad', async () => {
        (obtenerEnvio as jest.Mock)
            .mockResolvedValueOnce({ envio, pagos: [], hayChofer: false })
            .mockResolvedValueOnce({ envio, pagos: [], hayChofer: true });
        await render(<PagoScreen navigation={{}} route={ruta} />);
        expect(await screen.findByText(/No hay choferes disponibles/)).toBeOnTheScreen();
        expect(screen.queryByText('Mercado Pago')).toBeNull();
        await fireEvent.press(screen.getByText('Actualizar estado'));
        expect(await screen.findByText(/Hay un vehículo compatible/)).toBeOnTheScreen();
        expect(screen.getByText('Mercado Pago')).toBeOnTheScreen();
    });

    test('un cobro real en procesamiento impide iniciar otro', async () => {
        (obtenerEnvio as jest.Mock).mockResolvedValueOnce({
            envio, pagos: [{ estado: 'pendiente', modoProc: 'real', pagoExtId: 'prueba' }],
        });
        await render(<PagoScreen navigation={{}} route={ruta} />);
        expect(await screen.findByText('Pago en procesamiento')).toBeOnTheScreen();
        expect(screen.queryByText('Tarjeta de débito/crédito')).toBeNull();
    });

    test('si falla la consulta se puede reintentar sin cobrar', async () => {
        (obtenerEnvio as jest.Mock).mockResolvedValueOnce(null);
        await render(<PagoScreen navigation={{}} route={ruta} />);
        await fireEvent.press(await screen.findByText('Actualizar estado'));
        expect(await screen.findByText('Mercado Pago')).toBeOnTheScreen();
        expect(pagar).not.toHaveBeenCalled();
    });
});

test('un PIN bloqueado ofrece soporte sin exponer el código', async () => {
    const soporte = jest.fn();
    await render(<TarjetaPin entrega={{ pin: '1234', pinBloqueado: true, conFoto: false, fotoUrl: null }} onSoporte={soporte} />);
    expect(screen.queryByText('1234')).toBeNull();
    await fireEvent.press(screen.getByText('Contactar a soporte'));
    expect(soporte).toHaveBeenCalledTimes(1);
});
