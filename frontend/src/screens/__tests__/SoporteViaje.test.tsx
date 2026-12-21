import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import SoporteScreen from '../SoporteScreen';
import { crearTicket, enviarMensaje, escalarTicket, listarTickets, obtenerTicket } from '../../services/soporteService';

jest.mock('../../services/soporteService', () => ({
    crearTicket: jest.fn(),
    enviarMensaje: jest.fn(),
    escalarTicket: jest.fn(),
    listarTickets: jest.fn(),
    obtenerTicket: jest.fn(),
    resolverTicket: jest.fn(),
}));
jest.mock('../../services/realtimeSoporte', () => ({ escucharMensajes: jest.fn(() => Promise.resolve(null)) }));
jest.mock('../../services/permisos', () => ({ puede: () => false }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-file-system/legacy', () => ({ readAsStringAsync: jest.fn() }));
jest.mock('../../hooks/usePreferencias', () => ({ usePreferencias: () => ({ tema: 'oscuro' }) }));
jest.mock('../../hooks/useMovimientoReducido', () => ({ useMovimientoReducido: () => true }));

const ENVIO = 'TRK-2026-000123';
const TICKET = {
    id: 1,
    codigo: 'SOP-2026-000001',
    asunto: `Viaje ${ENVIO}: El cliente no está o no responde`,
    categoria: 'otro',
    estado: 'escalado',
    envioCodigo: ENVIO,
    ultimoMensajeEn: '2026-12-21T12:00:00Z',
};

beforeEach(() => {
    jest.clearAllMocks();
    (listarTickets as jest.Mock).mockResolvedValue([]);
    (crearTicket as jest.Mock).mockResolvedValue(TICKET);
    (enviarMensaje as jest.Mock).mockResolvedValue({ mensaje: {} });
    (escalarTicket as jest.Mock).mockResolvedValue(true);
    (obtenerTicket as jest.Mock).mockResolvedValue({ ticket: TICKET, mensajes: [] });
});

describe('Soporte desde el viaje del chofer', () => {
    test('con el envío precargado, el aviso abre la consulta vinculada y la pasa a una persona', async () => {
        await render(<SoporteScreen route={{ params: { envioCodigo: ENVIO } }} />);

        expect(await screen.findByText(`¿Qué pasa con el viaje ${ENVIO}?`)).toBeOnTheScreen();
        expect(screen.queryByText('¿Con qué necesitás ayuda?')).toBeNull();

        fireEvent.press(screen.getByText('El cliente no está o no responde'));

        expect(await screen.findByText(TICKET.asunto)).toBeOnTheScreen();
        expect(crearTicket).toHaveBeenCalledWith({
            asunto: `Viaje ${ENVIO}: El cliente no está o no responde`,
            categoria: 'otro',
            envioCodigo: ENVIO,
        });
        expect(enviarMensaje).toHaveBeenCalledWith(TICKET.codigo, expect.objectContaining({ autor: 'bot' }));
        expect(escalarTicket).toHaveBeenCalledWith(TICKET.codigo);
    });

    test('"Es otra consulta" vuelve a las opciones generales', async () => {
        await render(<SoporteScreen route={{ params: { envioCodigo: ENVIO } }} />);
        fireEvent.press(await screen.findByText('Es otra consulta'));
        expect(await screen.findByText('¿Con qué necesitás ayuda?')).toBeOnTheScreen();
        expect(crearTicket).not.toHaveBeenCalled();
    });

    test('sin envío muestra las opciones generales', async () => {
        await render(<SoporteScreen />);
        expect(await screen.findByText('¿Con qué necesitás ayuda?')).toBeOnTheScreen();
        expect(screen.queryByText(/¿Qué pasa con el viaje/)).toBeNull();
    });
});
