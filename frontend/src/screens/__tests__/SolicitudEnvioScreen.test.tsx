import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import SolicitudEnvioScreen from '../SolicitudEnvioScreen';
import { cotizarYGuardar } from '../../services/solicitudEnvioService';
import { cotizarSync } from '../../services/botLogistica/tarifas';
import type { EnvioData } from '../../helpers/pasosSolicitudEnvio';

// Sin animación de tipeo: los mensajes de Boxy aparecen completos.
let mockReducido = true;
jest.mock('../../hooks/useMovimientoReducido', () => ({ useMovimientoReducido: () => mockReducido }));
jest.mock('../../services/enviosService', () => ({ crearEnvio: jest.fn() }));
jest.mock('../../services/cotizacionesService', () => ({ guardarCotizacion: jest.fn() }));
jest.mock('../../services/solicitudEnvioService', () => ({
    ...jest.requireActual('../../services/solicitudEnvioService'),
    cotizarYGuardar: jest.fn(),
}));

const cotizar = cotizarYGuardar as jest.Mock;

// La cotización es la real de Boxy con los datos que recibe la pantalla.
cotizar.mockImplementation(async (d: EnvioData) => {
    const r = cotizarSync({ origen: d.origen, destino: d.destino, descripcionCarga: d.descripcion, pesoKg: parseFloat(d.peso), bultos: parseInt(d.bultos, 10) });
    if (!r.exito) return { texto: r.motivo };
    return { texto: `Cotización con ${d.peso} kg.`, cotizacion: r.cotizacion };
});

const navigation = { navigate: jest.fn(), addListener: jest.fn(() => () => undefined) };
const TIEMPO = { timeout: 15000 };

async function responder(texto: string) {
    // Espera a que Boxy termine de responder y el campo vuelva a estar habilitado.
    await waitFor(() => expect(screen.getByLabelText('Tu respuesta a Boxy').props.editable).toBe(true), TIEMPO);
    await fireEvent.changeText(screen.getByLabelText('Tu respuesta a Boxy'), texto);
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar mensaje a Boxy' }));
}

/** Toca una respuesta anterior cuando Boxy terminó de responder (mientras escribe, no se puede). */
async function tocarRespuesta(nombre: RegExp | string) {
    const boton = await screen.findByRole('button', { name: nombre }, TIEMPO);
    await waitFor(() => expect(boton).toBeEnabled(), TIEMPO);
    await fireEvent.press(boton);
}

async function saltar() {
    const boton = await screen.findByText('Saltar este dato', {}, TIEMPO);
    await waitFor(() => expect(screen.getByLabelText('Tu respuesta a Boxy').props.editable).toBe(true), TIEMPO);
    await fireEvent.press(boton);
}

beforeEach(() => cotizar.mockClear());

describe('SolicitudEnvioScreen: corregir una respuesta (US-02)', () => {
    test('a mitad de la charla, se toca la respuesta, se corrige y Boxy sigue donde estaba', async () => {
        await render(<SolicitudEnvioScreen navigation={navigation} />);
        await responder('Cabildo 2000, Belgrano');
        await responder('Rivadavia 5000, Caballito');

        // Toque 1: la respuesta del retiro.
        await tocarRespuesta(/^Corregir el punto de retiro: Cabildo 2000/);
        expect(screen.getByText('Corregí el punto de retiro')).toBeOnTheScreen();
        expect(screen.getByLabelText('Tu respuesta a Boxy').props.value).toBe('Cabildo 2000, Belgrano, CABA');

        // Toque 2: enviar el dato corregido.
        await responder('Av. Santa Fe 3200, Palermo');
        expect(await screen.findByText(/Corregido\. Sigo donde estábamos: ¿Qué vas a enviar\?/, {}, TIEMPO)).toBeOnTheScreen();
        expect(screen.getByRole('button', { name: /^Corregir el punto de retiro: Av\. Santa Fe 3200/ })).toBeOnTheScreen();
        expect(screen.queryByRole('button', { name: /^Corregir el punto de retiro: Cabildo/ })).toBeNull();
    });

    test('con la cotización hecha, corregir el peso recotiza y la anterior ya no se puede confirmar', async () => {
        await render(<SolicitudEnvioScreen navigation={navigation} />);
        await responder('Cabildo 2000, Belgrano');
        await responder('Rivadavia 5000, Caballito');
        await responder('documentos');
        await responder('2 kg');
        await responder('1');
        await saltar();
        await saltar();
        await saltar();
        expect(cotizar).not.toHaveBeenCalled();
        await tocarRespuesta('Usar Confirmar y cotizar');
        await screen.findByText('Cotización con 2 kg.', {}, TIEMPO);
        expect(cotizar).toHaveBeenCalledTimes(1);

        await tocarRespuesta('Corregir el peso: 2 kg');
        await responder('15 kg');

        expect(cotizar).toHaveBeenCalledTimes(1);
        expect(screen.queryByText('Confirmar y Solicitar Chofer')).toBeNull();
        await tocarRespuesta('Usar Confirmar y cotizar');
        await screen.findByText('Cotización con 15 kg.', {}, TIEMPO);
        expect(cotizar).toHaveBeenCalledTimes(2);
        expect(cotizar.mock.calls[1][0]).toMatchObject({ peso: '15', origen: 'Cabildo 2000, Belgrano, CABA' });
        expect(screen.getAllByText('Confirmar y Solicitar Chofer')).toHaveLength(1);
        expect(screen.getByText('Reemplazada por la cotización con el dato corregido.')).toBeOnTheScreen();
    }, 30000);

    test('cancelar la corrección deja todo como estaba', async () => {
        await render(<SolicitudEnvioScreen navigation={navigation} />);
        await responder('Cabildo 2000, Belgrano');
        await tocarRespuesta(/^Corregir el punto de retiro/);
        await fireEvent.press(screen.getByRole('button', { name: 'Cancelar corrección' }));

        expect(screen.queryByText('Corregí el punto de retiro')).toBeNull();
        expect(screen.getByLabelText('Tu respuesta a Boxy').props.value).toBe('');
    });
});

describe('SolicitudEnvioScreen: Enter mientras Boxy responde', () => {
    // Acá Boxy sí escribe con animación, para que esté ocupado al apretar Enter.
    beforeEach(() => { mockReducido = false; });
    afterEach(() => { mockReducido = true; });

    test('la respuesta queda en espera y se manda sola cuando Boxy termina', async () => {
        await render(<SolicitudEnvioScreen navigation={navigation} />);
        // Boxy termina el saludo y se contesta el retiro.
        const enviar = screen.getByRole('button', { name: 'Enviar mensaje a Boxy' });
        await fireEvent.changeText(screen.getByLabelText('Tu respuesta a Boxy'), 'Cabildo 2000, Belgrano');
        await waitFor(() => expect(enviar).toBeEnabled(), TIEMPO);
        await fireEvent.press(enviar);
        // Boxy queda ocupado respondiendo al retiro.
        await waitFor(() => expect(enviar).toBeDisabled(), TIEMPO);

        // Sin esperar a Boxy: se escribe la entrega y se aprieta Enter enseguida.
        const campo = screen.getByLabelText('Tu respuesta a Boxy');
        await fireEvent.changeText(campo, 'Rivadavia 5000, Caballito');
        await fireEvent(campo, 'submitEditing');
        // El campo se vacía enseguida, y lo que se escribe después es la respuesta siguiente.
        expect(screen.getByLabelText('Tu respuesta a Boxy').props.value).toBe('');
        await fireEvent.changeText(campo, 'Ropa');
        await fireEvent(campo, 'submitEditing');

        // Nada se pierde ni se pega: cada respuesta sale sola y en orden.
        expect(await screen.findByRole('button', { name: /^Corregir el punto de entrega: Rivadavia 5000, Caballito/ }, TIEMPO)).toBeOnTheScreen();
        expect(await screen.findByRole('button', { name: /: Ropa$/ }, TIEMPO)).toBeOnTheScreen();
        expect(await screen.findByText(/peso total aproximado/, {}, TIEMPO)).toBeOnTheScreen();
    }, 30000);
});

async function hastaCarga() {
    await render(<SolicitudEnvioScreen navigation={navigation} />);
    await responder('Cabildo 2000, Belgrano');
    await responder('Rivadavia 5000, Caballito');
}

test('una sola frase conserva las zonas y no vuelve a pedir el peso ni la cantidad', async () => {
    await render(<SolicitudEnvioScreen navigation={navigation} />);
    await responder('Quiero mandar tres cajas de ropa de 5 kg cada una desde Palermo hasta Caballito');
    expect(screen.getByText(/15 kg en total/)).toBeOnTheScreen();
    await tocarRespuesta('Usar Sí, exactamente');
    expect(screen.getByText(/Para Palermo/)).toBeOnTheScreen();
    await responder('Santa Fe 3200, Palermo');
    expect(screen.getByText(/Para Caballito/)).toBeOnTheScreen();
    await responder('Rivadavia 5000, Caballito');
    await saltar();
    await saltar();
    await saltar();
    await responder('No pesa 15, pesa 18 kilos');
    expect(screen.getByText(/Peso total · 18 kg/)).toBeOnTheScreen();
    await responder('En realidad son cuatro cajas');
    expect(screen.getByText(/Bultos · 4/)).toBeOnTheScreen();
    expect(cotizar).not.toHaveBeenCalled();
    await tocarRespuesta('Usar Confirmar y cotizar');
    expect(cotizar.mock.calls[0][0]).toMatchObject({ peso: '18', bultos: '4', descripcion: '4 cajas de ropa' });
    await responder('Confirmar y cotizar');
    expect(cotizar).toHaveBeenCalledTimes(1);
});

test('confirma una sugerencia, vuelve a validar y ofrece soporte ante dudas reiteradas', async () => {
    await hastaCarga();
    await responder('una valena');
    await tocarRespuesta('Usar Sí, exactamente');
    expect(screen.getByText(/No transportamos animales vivos/)).toBeOnTheScreen();
    await responder('algo');
    await responder('un cosotron');
    await tocarRespuesta('Usar Hablar con soporte');
    expect(navigation.navigate).toHaveBeenCalledWith('Soporte');
    expect(cotizar).not.toHaveBeenCalled();
    await responder('Cancelar pedido');
    expect(screen.queryByText('una valena')).toBeNull();
});

test('aclara comida, recupera el hilo después de ayuda y permite corregir desde el resumen', async () => {
    await hastaCarga();
    await responder('comida');
    await tocarRespuesta('Usar Refrigerado');
    await responder('No sé cuánto pesa');
    expect(screen.getByText(/con el embalaje/)).toBeOnTheScreen();
    await responder('3 kg');
    await responder('1');
    await saltar();
    await saltar();
    await saltar();
    expect(screen.getByText(/Cadena de frío activa/)).toBeOnTheScreen();
    await tocarRespuesta('Usar Editar información');
    await tocarRespuesta('Usar Cambiar destino');
    await responder('Mitre 450, Quilmes');
    expect(screen.getByText(/Entrega · Mitre 450/)).toBeOnTheScreen();
    expect(cotizar).not.toHaveBeenCalled();
});

test('un peso atípico impide cotizar hasta aclarar el modelo', async () => {
    await hastaCarga();
    await responder('una eladera');
    await tocarRespuesta('Usar Sí, exactamente');
    await responder('2 kg');
    expect(screen.getByText(/peso parece atípico/)).toBeOnTheScreen();
    await tocarRespuesta('Usar Es una heladera portátil');
    expect(screen.getByText(/Cuántos bultos/)).toBeOnTheScreen();
    await responder('1');
    await responder('Mostrar resumen');
    expect(screen.getByText(/Carga · Heladera portátil/)).toBeOnTheScreen();
    expect(cotizar).not.toHaveBeenCalled();
});

test('una caja requiere contenido y la negativa a una sugerencia conserva las direcciones', async () => {
    await hastaCarga();
    await responder('una caja');
    await responder('bicileta');
    await tocarRespuesta('Usar No, es otra cosa');
    await responder('una lámpara');
    await tocarRespuesta('Usar Con vidrio');
    await responder('Mostrar resumen');
    expect(screen.getByText(/Carga · una lámpara Con vidrio/)).toBeOnTheScreen();
    expect(screen.getByText(/Embalaje reforzado/)).toBeOnTheScreen();
});

test('corregir los bultos vuelve a validar el peso deducido antes de cotizar', async () => {
    await hastaCarga();
    await responder('tres cajas de ropa de 5 kg cada una');
    await tocarRespuesta('Usar Sí, exactamente');
    await responder('En realidad son cuatro cajas');
    expect(screen.getByText(/serían 20 kg/)).toBeOnTheScreen();
    expect(screen.getByLabelText('Tu respuesta a Boxy').props.value).toBe('20');
    await responder('20 kg');
    await responder('Mostrar resumen');
    expect(screen.getByText(/Peso total · 20 kg/)).toBeOnTheScreen();
    expect(cotizar).not.toHaveBeenCalled();
});
