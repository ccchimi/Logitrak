import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import SolicitudEnvioScreen from '../SolicitudEnvioScreen';
import PagoScreen from '../PagoScreen';
import { cotizarYGuardar } from '../../services/solicitudEnvioService';
import { cotizarSync } from '../../services/botLogistica/tarifas';
import { iniciarCheckout, pagarConTarjeta } from '../../services/pagosService';
import {
    auditarAmpliacion,
    auditarContraste,
    componer,
    contraste,
    parsearColor,
    type FallaAmpliacion,
    type FallaContraste,
} from '../../__pruebas__/contraste';
import { CLARO } from '../../theme/paleta';
import { DISENO } from '../../theme/diseno';
import type { EnvioData } from '../../helpers/pasosSolicitudEnvio';

// Auditoría de contraste de US-04: Boxy y el pago, en los dos temas, con los
// estados que más texto muestran (rechazo con sugerencias, cotización,
// corrección, formulario con errores, QR y pago aprobado).

let mockTema: 'oscuro' | 'claro' = 'oscuro';
jest.mock('../../hooks/usePreferencias', () => ({ usePreferencias: () => ({ tema: mockTema }) }));
jest.mock('../../hooks/useMovimientoReducido', () => ({ useMovimientoReducido: () => true }));
jest.mock('../../services/enviosService', () => ({ crearEnvio: jest.fn(), obtenerEnvio: jest.fn().mockResolvedValue({
    envio: { codigo: 'ENV-1', precio: 9000, estado: 'pendiente', estadoPago: 'pendiente' }, pagos: [],
}) }));
jest.mock('../../services/cotizacionesService', () => ({ guardarCotizacion: jest.fn() }));
jest.mock('../../services/cuponesService', () => ({ listarCupones: jest.fn().mockResolvedValue([]) }));
jest.mock('../../services/pagosService', () => ({
    iniciarCheckout: jest.fn(),
    pagarConTarjeta: jest.fn(),
    confirmarPagoSandbox: jest.fn(),
    obtenerPago: jest.fn(),
}));
jest.mock('../../services/solicitudEnvioService', () => ({
    ...jest.requireActual('../../services/solicitudEnvioService'),
    cotizarYGuardar: jest.fn(),
}));

(cotizarYGuardar as jest.Mock).mockImplementation(async (d: EnvioData) => {
    const r = cotizarSync({ origen: d.origen, destino: d.destino, descripcionCarga: d.descripcion, pesoKg: parseFloat(d.peso), bultos: parseInt(d.bultos, 10) });
    return r.exito ? { texto: 'Listo, esta es mi cotización.', cotizacion: r.cotizacion } : { texto: r.motivo };
});

const TIEMPO = { timeout: 5000 };
const fondo = () => (mockTema === 'claro' ? CLARO.fondo : DISENO.fondo);
const fallas: Record<string, FallaContraste[]> = {};
const recortes: Record<string, FallaAmpliacion[]> = {};
function auditar(estado: string) {
    const lista = auditarContraste(screen.root as never, fondo());
    if (lista.length) fallas[`${mockTema} · ${estado}`] = lista;
    const ampliacion = auditarAmpliacion(screen.root as never);
    if (ampliacion.length) recortes[estado] = ampliacion;
}

async function responder(texto: string) {
    await waitFor(() => expect(screen.getByLabelText('Tu respuesta a Boxy').props.editable).toBe(true), TIEMPO);
    await fireEvent.changeText(screen.getByLabelText('Tu respuesta a Boxy'), texto);
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar mensaje a Boxy' }));
}

async function saltar() {
    const boton = await screen.findByText('Saltar este dato', {}, TIEMPO);
    await waitFor(() => expect(screen.getByLabelText('Tu respuesta a Boxy').props.editable).toBe(true), TIEMPO);
    await fireEvent.press(boton);
}

describe('cálculo de contraste de la auditoría', () => {
    test('coincide con los valores de referencia de WCAG', () => {
        expect(contraste(parsearColor('#FFFFFF')!, parsearColor('#000000')!)).toBeCloseTo(21, 5);
        expect(contraste(parsearColor('#767676')!, parsearColor('white')!)).toBeCloseTo(4.54, 2);
        expect(contraste(parsearColor('#777')!, parsearColor('#FFF')!)).toBeLessThan(4.5);
    });

    test('compone la transparencia del texto y del fondo', () => {
        // Blanco al 50 % sobre negro es un gris medio.
        expect(componer(parsearColor('rgba(255,255,255,0.5)')!, [0, 0, 0, 1])).toEqual([127.5, 127.5, 127.5, 1]);
        expect(parsearColor('#FFDE0080')![3]).toBeCloseTo(0.5, 2);
        expect(parsearColor('cualquiera')).toBeNull();
    });
});

describe.each(['oscuro', 'claro'] as const)('contraste mínimo 4,5:1 y texto ampliable (US-04), tema %s', (t) => {
    beforeEach(() => {
        mockTema = t;
    });

    test('Boxy: rechazo con sugerencias, cotización y corrección', async () => {
        await render(<SolicitudEnvioScreen navigation={{ navigate: jest.fn(), addListener: () => () => undefined }} />);
        await responder('Av. Corrientes 1300, Rsrio');
        await screen.findAllByRole('button', { name: /^Usar / }, TIEMPO);
        auditar('Boxy, dirección rechazada');

        await responder('Cabildo 2000, Belgrano');
        await responder('Rivadavia 5000, Caballito');
        await responder('documentos');
        await responder('2 kg');
        await responder('1');
        await saltar();
        await saltar();
        await saltar();
        auditar('Boxy, resumen editable');
        await fireEvent.press(await screen.findByRole('button', { name: 'Usar Confirmar y cotizar' }, TIEMPO));
        await screen.findByText('Confirmar y Solicitar Chofer', {}, TIEMPO);
        auditar('Boxy, cotización');

        const peso = screen.getByRole('button', { name: 'Corregir el peso: 2 kg' });
        await waitFor(() => expect(peso).toBeEnabled(), TIEMPO);
        await fireEvent.press(peso);
        auditar('Boxy, corrección');
        expect({ contraste: fallas, ampliacion: recortes }).toEqual({ contraste: {}, ampliacion: {} });
    }, 30000);

    test('Pago: métodos, tarjeta con errores, QR y pago aprobado', async () => {
        const ruta = { params: { envioCodigo: 'ENV-1', monto: 9000 } };
        const nav = { goBack: jest.fn(), replace: jest.fn() };
        await render(<PagoScreen navigation={nav} route={ruta} />);
        await screen.findByText('Tarjeta de débito/crédito');
        auditar('Pago, métodos');

        await fireEvent.press(screen.getByText('Tarjeta de débito/crédito'));
        await fireEvent.changeText(screen.getByLabelText('Número de tarjeta'), '4509953566233705');
        await fireEvent.press(screen.getByText(/^Pagar /));
        await screen.findAllByRole('alert');
        auditar('Pago, tarjeta con errores');

        (pagarConTarjeta as jest.Mock).mockResolvedValue({
            aprobado: true,
            pago: { codigo: 'PAG-1', metodo: 'tarjeta', estado: 'aprobado', monto: 9000, tarjetaMarca: 'visa', tarjetaUltimos: '3704' },
        });
        await fireEvent.changeText(screen.getByLabelText('Número de tarjeta'), '4509953566233704');
        await fireEvent.changeText(screen.getByLabelText('Titular'), 'APRO');
        await fireEvent.changeText(screen.getByLabelText('Vencimiento'), '1130');
        await fireEvent.changeText(screen.getByLabelText('Código de seguridad'), '123');
        await fireEvent.press(screen.getByText(/^Pagar /));
        await screen.findByText('Ya podés seguir tu envío en tiempo real.', {}, TIEMPO);
        auditar('Pago, aprobado');

        (iniciarCheckout as jest.Mock).mockResolvedValue({
            checkout: { sandbox: true, url: 'https://ejemplo.invalid', deeplink: 'mp://pago', qr: null },
            pago: { codigo: 'PAG-2', metodo: 'mercadopago', estado: 'pendiente', monto: 9000 },
        });
        await render(<PagoScreen navigation={nav} route={ruta} />);
        await fireEvent.press(await screen.findByText('Mercado Pago'));
        await screen.findByText(/MODO PRUEBA/, {}, TIEMPO);
        auditar('Pago, QR');
        expect({ contraste: fallas, ampliacion: recortes }).toEqual({ contraste: {}, ampliacion: {} });
    }, 30000);
});
