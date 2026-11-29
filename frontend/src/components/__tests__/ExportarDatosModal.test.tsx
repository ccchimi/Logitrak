import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import ExportarDatosModal from '../ExportarDatosModal';
import { exportarDatosCuenta } from '../../services/perfilService';
import { guardarArchivo, guardarZip } from '../../services/descargas';

jest.mock('../../services/perfilService', () => ({ exportarDatosCuenta: jest.fn() }));
jest.mock('../../services/descargas', () => ({ guardarArchivo: jest.fn(), guardarZip: jest.fn() }));

const exportar = exportarDatosCuenta as jest.Mock;
const datos = {
    formato: 'logitrak.exportacion',
    generadoEn: '2026-11-28T12:00:00.000Z',
    cuenta: { usuario: 'ana', rol: 'cliente' },
    chofer: null,
    envios: [{}],
    pagos: [],
    cupones: [],
    soporte: [],
    archivos: { incluidos: 2, noIncluidos: [] },
};

beforeEach(() => jest.clearAllMocks());

async function descargar() {
    await fireEvent.changeText(screen.getByLabelText('Contraseña actual'), 'mi-clave');
    await fireEvent.press(screen.getByRole('button', { name: /Descargar/ }));
}

describe('ExportarDatosModal (pendiente #12)', () => {
    test('guarda el .zip con las fotos y avisa qué incluye', async () => {
        exportar.mockResolvedValue({ exito: true, archivo: 'logitrak-datos-ana-2026-11-28.zip', datos, zipBase64: 'UEsFBg==' });
        (guardarZip as jest.Mock).mockResolvedValue({ exito: true, mensaje: 'Se descargó logitrak-datos-ana-2026-11-28.zip.' });
        const onDescargado = jest.fn();
        await render(<ExportarDatosModal visible onClose={jest.fn()} onDescargado={onDescargado} />);
        await descargar();

        expect(exportar).toHaveBeenCalledWith('mi-clave');
        expect(guardarZip).toHaveBeenCalledWith('logitrak-datos-ana-2026-11-28.zip', 'UEsFBg==');
        expect(guardarArchivo).not.toHaveBeenCalled();
        expect(onDescargado).toHaveBeenCalledWith(expect.stringContaining('2 fotos y adjuntos'));
    });

    test('con un servidor viejo, sin .zip, guarda el .json de siempre', async () => {
        exportar.mockResolvedValue({ exito: true, archivo: 'logitrak-datos-ana.json', datos: { ...datos, archivos: undefined } });
        (guardarArchivo as jest.Mock).mockResolvedValue({ exito: true, mensaje: 'Listo.' });
        await render(<ExportarDatosModal visible onClose={jest.fn()} onDescargado={jest.fn()} />);
        await descargar();

        expect(guardarArchivo).toHaveBeenCalledWith('logitrak-datos-ana.json', expect.stringContaining('"formato"'));
        expect(guardarZip).not.toHaveBeenCalled();
    });
});
