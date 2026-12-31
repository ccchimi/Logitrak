import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import DocumentacionScreen, { estadoDelDocumento } from '../DocumentacionScreen';
import { resumenDocumentacion } from '../../components/chofer/AvisoDocumentacion';
import { datosDelDocumento } from '../../components/admin/DocumentacionPorRevisar';
import { miDocumentacion, subirDocumento } from '../../services/documentacionService';

jest.mock('../../services/documentacionService', () => ({
    miDocumentacion: jest.fn(),
    subirDocumento: jest.fn(),
}));
jest.mock('expo-image-picker', () => ({
    requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
    launchCameraAsync: jest.fn(async () => ({ canceled: false, assets: [{ uri: 'file://foto.jpg', base64: 'AAAA' }] })),
    launchImageLibraryAsync: jest.fn(async () => ({ canceled: false, assets: [{ uri: 'file://foto.jpg', base64: 'AAAA' }] })),
}));
jest.mock('../../hooks/usePreferencias', () => ({ usePreferencias: () => ({ tema: 'oscuro' }) }));
jest.mock('../../hooks/useMovimientoReducido', () => ({ useMovimientoReducido: () => true }));

const mi = miDocumentacion as jest.Mock;
const subir = subirDocumento as jest.Mock;

const ESTADO = {
    completa: false, faltantes: ['licencia'], vencidos: [], porVencer: [], rechazados: ['seguro'], pendientes: [],
    puedeTrabajar: false, bloqueo: 'El equipo rechazó un documento (Seguro del vehículo): cargalo de nuevo para volver a recibir envíos.',
};
const doc = (tipo: string, extra = {}) => ({
    tipo, nombre: tipo, venceEn: null, emitidoEn: null, detalle: {}, estado: 'aprobado', motivoRechazo: null,
    revisadoEn: null, actualizadoEn: '2026-12-20T00:00:00Z', tieneFoto: true, ...extra,
});

beforeEach(() => {
    jest.clearAllMocks();
    mi.mockResolvedValue({
        exito: true,
        vehiculo: { id: 'moto', patente: 'A123BCD', marcaModelo: 'Honda Wave', anio: 2022 },
        documentos: [
            doc('cedula', { detalle: { patente: 'A123BCD', marcaModelo: 'Honda Wave', anio: 2022 } }),
            doc('seguro', { estado: 'rechazado', motivoRechazo: 'La póliza no se lee.', venceEn: '2027-05-01' }),
            doc('vtv', { venceEn: '2027-06-01', estado: 'pendiente' }),
            doc('antecedentes', { emitidoEn: '2026-12-01', venceEn: '2027-12-01' }),
            doc('arca', { detalle: { condicion: 'monotributo' } }),
        ],
        estado: ESTADO,
    });
});

describe('DocumentacionScreen', () => {
    test('destaca primero el vencimiento más cercano según el estado del servidor', async () => {
        const ficha = await mi();
        mi.mockResolvedValueOnce({
            ...ficha,
            documentos: [doc('licencia', { venceEn: '2027-05-21' }), doc('seguro', { venceEn: '2027-05-02' })],
            estado: { ...ESTADO, porVencer: ['licencia', 'seguro'] },
        });
        await render(<DocumentacionScreen />);
        expect(await screen.findByText('Próximos vencimientos')).toBeOnTheScreen();
        const fechas = screen.getAllByText(/^\d{2}\/\d{2}\/\d{4} · /);
        expect(fechas[0]).toHaveTextContent('02/05/2027 · Seguro del vehículo');
        expect(fechas[1]).toHaveTextContent('21/05/2027 · Licencia de conducir');
    });

    test('muestra por qué no recibe envíos y el estado de cada documento', async () => {
        await render(<DocumentacionScreen />);
        expect(await screen.findByText('Por ahora no recibís envíos')).toBeOnTheScreen();
        expect(screen.getByText(/rechazó un documento/)).toBeOnTheScreen();
        expect(screen.getByText('Falta cargar')).toBeOnTheScreen();
        expect(screen.getByText('Rechazado: La póliza no se lee.')).toBeOnTheScreen();
        expect(screen.getByText('En revisión · vence el 01/06/2027')).toBeOnTheScreen();
        expect(screen.getByText(/Honda Wave 2022 · A123BCD/)).toBeOnTheScreen();
    });

    test('carga la licencia: valida la categoría para la moto y la sube', async () => {
        subir.mockResolvedValue({
            exito: true,
            mensaje: 'Recibimos el documento (Licencia de conducir). El equipo lo va a revisar.',
            documento: doc('licencia', { estado: 'pendiente', venceEn: '2030-01-01', detalle: { categoria: 'A' } }),
            estado: { ...ESTADO, faltantes: [], completa: true },
        });
        await render(<DocumentacionScreen />);
        await fireEvent.press(await screen.findByLabelText('Licencia de conducir: Falta cargar'));
        expect(screen.queryByText('B1')).toBeNull();
        await fireEvent.press(screen.getByRole('button', { name: /Guardar documento/ }));
        expect(await screen.findByText('Elegí la categoría de tu licencia.')).toBeOnTheScreen();
        expect(subir).not.toHaveBeenCalled();

        await fireEvent.press(screen.getByText('A'));
        await fireEvent.changeText(screen.getByPlaceholderText('DD/MM/AAAA'), '01012030');
        await fireEvent.press(screen.getByRole('button', { name: /Elegir/ }));
        expect(await screen.findByLabelText('Foto del documento cargada')).toBeOnTheScreen();
        await fireEvent.press(screen.getByRole('button', { name: /Guardar documento/ }));
        expect(await screen.findByText(/Recibimos el documento/)).toBeOnTheScreen();
        expect(subir).toHaveBeenCalledWith('licencia', { categoria: 'A', venceEn: '2030-01-01', fotoBase64: 'data:image/jpeg;base64,AAAA' });
    });

    test('un error de carga se puede reintentar', async () => {
        mi.mockResolvedValueOnce({ exito: false, error: 'Sin conexión' });
        await render(<DocumentacionScreen />);
        await fireEvent.press(await screen.findByText('Reintentar'));
        expect(await screen.findByText('Por ahora no recibís envíos')).toBeOnTheScreen();
    });
});

describe('textos de estado de la documentación', () => {
    const base = { ...ESTADO, rechazados: [], faltantes: [], bloqueo: null, puedeTrabajar: true, completa: true } as const;
    test('estado de un documento', () => {
        expect(estadoDelDocumento(undefined, base as never).texto).toBe('Falta cargar');
        expect(estadoDelDocumento(doc('licencia', { venceEn: '2026-12-01' }) as never, { ...base, vencidos: ['licencia'] } as never).texto)
            .toBe('Vencido el 01/12/2026: cargá el nuevo');
        expect(estadoDelDocumento(doc('licencia', { venceEn: '2027-01-10' }) as never, { ...base, porVencer: ['licencia'] } as never).texto)
            .toBe('Por vencer · vence el 10/01/2027');
        expect(estadoDelDocumento(doc('arca') as never, base as never).texto).toBe('Aprobado');
    });

    test('resumen en la consola del chofer', () => {
        expect(resumenDocumentacion(base as never).urgente).toBe(false);
        expect(resumenDocumentacion({ ...base, porVencer: ['seguro'] } as never).texto).toMatch(/Por vencer: Seguro del vehículo/);
        expect(resumenDocumentacion({ ...base, faltantes: ['vtv', 'arca'] } as never).texto).toBe('Te falta cargar 2 documentos.');
        expect(resumenDocumentacion(ESTADO as never).urgente).toBe(true);
    });

    test('datos de un documento para el equipo', () => {
        expect(datosDelDocumento(doc('seguro', { detalle: { aseguradora: 'La Segunda', poliza: 'P-1' }, venceEn: '2027-05-01' }) as never))
            .toBe('La Segunda · póliza P-1 · Vence el 01/05/2027');
        expect(datosDelDocumento(doc('arca', { detalle: { condicion: 'responsable_inscripto' } }) as never)).toBe('Responsable inscripto');
    });
});
