import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import CuentaCobroScreen from '../CuentaCobroScreen';
import { guardarCuentaCobro, misLiquidaciones, obtenerCuentaCobro } from '../../services/cobrosService';

jest.mock('../../services/cobrosService', () => ({
    obtenerCuentaCobro: jest.fn(),
    guardarCuentaCobro: jest.fn(),
    misLiquidaciones: jest.fn(),
}));

const obtener = obtenerCuentaCobro as jest.Mock;
const guardar = guardarCuentaCobro as jest.Mock;
const liquidaciones = misLiquidaciones as jest.Mock;

// Números inventados que cumplen los dígitos verificadores.
const CBU = '0170099240000012345672';

beforeEach(() => {
    jest.clearAllMocks();
    obtener.mockResolvedValue({ exito: true, cuenta: null });
    liquidaciones.mockResolvedValue({
        exito: true,
        esperaHoras: 72,
        totales: { porCobrar: 7800, cobrado: 0 },
        liquidaciones: [
            {
                codigo: 'LIQ-2026-000001',
                envioCodigo: 'TRK-2026-000010',
                tarifa: 10000,
                monto: 7800,
                comision: 2200,
                estado: 'pendiente',
                disponibleEn: '2099-01-01T00:00:00Z',
                pagadoEn: null,
                referencia: null,
                cuenta: null,
                error: null,
                creadoEn: '2026-12-03T00:00:00Z',
            },
        ],
    });
});

describe('CuentaCobroScreen', () => {
    test('muestra lo que tiene por cobrar y avisa si falta la cuenta', async () => {
        await render(<CuentaCobroScreen />);
        expect(await screen.findByText('TRK-2026-000010')).toBeOnTheScreen();
        expect(screen.getByText(/Sin una cuenta cargada/)).toBeOnTheScreen();
    });

    test('con datos inválidos no guarda y dice qué corregir', async () => {
        await render(<CuentaCobroScreen />);
        await fireEvent.changeText(screen.getByLabelText(/^Titular/), 'Juan Pérez');
        await fireEvent.changeText(screen.getByLabelText(/^CUIT/), '20123456781');
        await fireEvent.changeText(screen.getByLabelText(/^CBU/), '123');
        await fireEvent.press(screen.getByRole('button', { name: 'Guardar cuenta' }));
        expect(guardar).not.toHaveBeenCalled();
        expect(screen.getByText(/El CUIT o CUIL no es válido/)).toBeOnTheScreen();
        expect(screen.getByText(/El CBU o CVU no es válido/)).toBeOnTheScreen();
    });

    test('con datos válidos guarda solo los números', async () => {
        guardar.mockResolvedValue({ exito: true, cuenta: { titular: 'Juan Pérez', cuit: '20123456786', cbuCvu: CBU, tipo: 'CBU' } });
        await render(<CuentaCobroScreen />);
        await fireEvent.changeText(screen.getByLabelText(/^Titular/), ' Juan Pérez ');
        await fireEvent.changeText(screen.getByLabelText(/^CUIT/), '20-12345678-6');
        await fireEvent.changeText(screen.getByLabelText(/^CBU/), '0170099 2 40000012345672');
        await fireEvent.press(screen.getByRole('button', { name: 'Guardar cuenta' }));
        expect(guardar).toHaveBeenCalledWith({ titular: 'Juan Pérez', cuit: '20123456786', cbuCvu: CBU });
        expect(await screen.findByText(/Guardamos tu CBU/)).toBeOnTheScreen();
    });
});
