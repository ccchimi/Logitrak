import React from 'react';
import { Dimensions } from 'react-native';
import { auditarAmpliacion, auditarContraste } from '../../__pruebas__/contraste';
import { DISENO } from '../../theme/diseno';
import { CLARO } from '../../theme/paleta';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import CuentaCobroScreen from '../CuentaCobroScreen';
import { guardarCuentaCobro, misLiquidaciones, obtenerCuentaCobro } from '../../services/cobrosService';

jest.mock('../../services/cobrosService', () => ({
    obtenerCuentaCobro: jest.fn(),
    guardarCuentaCobro: jest.fn(),
    misLiquidaciones: jest.fn(),
}));

let mockTema = 'oscuro';
jest.mock('../../hooks/usePreferencias', () => ({ usePreferencias: () => ({ tema: mockTema }) }));
jest.mock('../../hooks/useMovimientoReducido', () => ({ useMovimientoReducido: () => true }));
afterEach(() => {
    jest.restoreAllMocks();
    mockTema = 'oscuro';
});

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

const cuenta = { titular: 'Juan Pérez', cuit: '20123456786', cbuCvu: CBU, tipo: 'CBU' };

test('oculta los identificadores y descarta los cambios al cancelar', async () => {
    obtener.mockResolvedValueOnce({ exito: true, cuenta });
    await render(<CuentaCobroScreen />);
    expect(await screen.findByText('CBU •••• 5672')).toBeOnTheScreen();
    expect(screen.getByText('CUIT/CUIL •••• 6786')).toBeOnTheScreen();
    expect(screen.queryByLabelText(/^Titular/)).toBeNull();
    await fireEvent.press(screen.getByText('Modificar cuenta'));
    await fireEvent.changeText(screen.getByLabelText(/^Titular/), 'Otro nombre');
    await fireEvent.press(screen.getByText('Cancelar'));
    expect(screen.getByText(cuenta.titular)).toBeOnTheScreen();
    expect(guardar).not.toHaveBeenCalled();
});

test('bloquea un segundo envío y permite reintentar sin perder los cambios', async () => {
    obtener.mockResolvedValueOnce({ exito: true, cuenta });
    let resolver!: (r: unknown) => void;
    guardar.mockReturnValueOnce(new Promise(r => { resolver = r; }));
    guardar.mockResolvedValueOnce({ exito: true, cuenta: { ...cuenta, titular: 'Nueva titular' } });
    await render(<CuentaCobroScreen />);
    await fireEvent.press(await screen.findByText('Modificar cuenta'));
    await fireEvent.changeText(screen.getByLabelText(/^Titular/), 'Nueva titular');
    await fireEvent.press(screen.getByText('Actualizar cuenta'));
    expect(screen.getByRole('button', { name: 'Actualizar cuenta' })).toBeDisabled();
    await fireEvent.press(screen.getByText('Actualizar cuenta'));
    expect(guardar).toHaveBeenCalledTimes(1);
    await act(async () => resolver({ exito: false, error: 'Error de guardado' }));
    expect(screen.getByText('Error de guardado')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Actualizar cuenta'));
    expect(await screen.findByText('Nueva titular')).toBeOnTheScreen();
    expect(guardar).toHaveBeenLastCalledWith({ titular: 'Nueva titular', cuit: cuenta.cuit, cbuCvu: CBU });
});

test('la falla de la cuenta no habilita el alta ni oculta los cobros', async () => {
    obtener.mockRejectedValueOnce(new Error());
    await render(<CuentaCobroScreen />);
    expect(await screen.findByText(/Próxima liquidación/)).toBeOnTheScreen();
    expect(screen.queryByText('Guardar cuenta')).toBeNull();
    await fireEvent.press(screen.getByText('Reintentar carga de cuenta'));
    expect(await screen.findByText('Guardar cuenta')).toBeOnTheScreen();
    expect(liquidaciones).toHaveBeenCalledTimes(1);
});

test('distingue saldos inaccesibles de una respuesta sin movimientos', async () => {
    liquidaciones.mockResolvedValueOnce({ exito: false, error: 'Sin conexión' })
        .mockResolvedValueOnce({ exito: true, totales: { porCobrar: 0, cobrado: 0 }, liquidaciones: [], esperaHoras: 0 });
    await render(<CuentaCobroScreen />);
    expect(await screen.findByText('Sin conexión')).toBeOnTheScreen();
    expect(screen.queryByText('$0')).toBeNull();
    await fireEvent.press(screen.getByText('Reintentar carga de liquidaciones'));
    expect(await screen.findByText(/Todavía no tenés liquidaciones/)).toBeOnTheScreen();
    expect(screen.getByText(/No hay espera/)).toBeOnTheScreen();
});

test('filtra por estado sin alterar saldos ni prometer reintentos', async () => {
    const base = await liquidaciones();
    const item = base.liquidaciones[0];
    liquidaciones.mockResolvedValueOnce({
        ...base, totales: { porCobrar: 7800, cobrado: 300.25 },
        liquidaciones: [
            { ...item, estado: 'fallida' },
            { ...item, codigo: 'LIQ-2', envioCodigo: null, estado: 'pagada', referencia: 'REF-12',
                tarifa: 400, comision: 99.75, monto: 300.25, pagadoEn: item.creadoEn },
        ],
    });
    await render(<CuentaCobroScreen />);
    expect(await screen.findByText(/Referencia · REF-12/)).toBeOnTheScreen();
    expect(screen.queryByText(/Próxima liquidación|se reintenta/i)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Fallida' }));
    expect(screen.queryByText('LIQ-2')).toBeNull();
    expect(screen.getByText(/La transferencia falló/)).toBeOnTheScreen();
    expect(screen.getByText(/^\$300[.,]25$/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'En proceso' }));
    expect(screen.getByText(/No hay movimientos/)).toBeOnTheScreen();
});

describe.each(['oscuro', 'claro'])('Tema %s', tema => {
    test.each([360, 390, 768, 844, 1024, 1440, 1920])('contraste y ampliación a %i px', async width => {
        mockTema = tema;
        jest.spyOn(Dimensions, 'get').mockReturnValue({
            width, height: width === 844 ? 390 : 800, scale: 1, fontScale: 1,
        });
        obtener.mockResolvedValueOnce({ exito: true, cuenta });
        await render(<CuentaCobroScreen />);
        const fondo = tema === 'claro' ? CLARO.fondo : DISENO.fondo;
        expect(await screen.findByText('Modificar cuenta')).toBeOnTheScreen();
        expect(auditarContraste(screen.root as never, fondo)).toEqual([]);
        expect(auditarAmpliacion(screen.root as never)).toEqual([]);
        await fireEvent.press(screen.getByText('Modificar cuenta'));
        expect(auditarContraste(screen.root as never, fondo)).toEqual([]);
        expect(auditarAmpliacion(screen.root as never)).toEqual([]);
    });
});

test('avisa el límite del servidor y permite ver más sin volver a consultar', async () => {
    const base = await liquidaciones();
    const lista = Array.from({ length: 100 }, (_, i) => ({
        ...base.liquidaciones[0], codigo: 'LIQ-' + i, envioCodigo: 'ENV-' + i,
    }));
    liquidaciones.mockClear().mockResolvedValueOnce({ ...base, liquidaciones: lista });
    await render(<CuentaCobroScreen />);
    expect(await screen.findByText(/últimas 100 liquidaciones/)).toBeOnTheScreen();
    expect(screen.queryByText('ENV-8')).toBeNull();
    await fireEvent.press(screen.getByText('Ver más movimientos'));
    expect(screen.getByText('ENV-8')).toBeOnTheScreen();
    expect(liquidaciones).toHaveBeenCalledTimes(1);
});

test('valida los verificadores al completar los datos y no trunca dígitos extra', async () => {
    await render(<CuentaCobroScreen />);
    const banco = await screen.findByLabelText(/^CBU/);
    await fireEvent.changeText(banco, CBU + '0');
    expect(screen.getByText(/El CBU o CVU no es válido/)).toBeOnTheScreen();
    await fireEvent.changeText(banco, CBU);
    expect(screen.queryByText(/El CBU o CVU no es válido/)).toBeNull();
    await fireEvent.changeText(screen.getByLabelText(/^CUIT/), '20123456781');
    expect(screen.getByText(/El CUIT o CUIL no es válido/)).toBeOnTheScreen();
    expect(guardar).not.toHaveBeenCalled();
});
