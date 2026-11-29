import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import ComposerBoxy from '../ComposerBoxy';
import { interpretarRespuesta } from '../../../services/botLogistica';
import { CHAT_STEPS } from '../../../helpers/pasosSolicitudEnvio';

function props(extra: Partial<React.ComponentProps<typeof ComposerBoxy>> = {}) {
    return {
        pregunta: CHAT_STEPS[0],
        confirmacion: null,
        texto: '',
        deshabilitado: false,
        envioDeshabilitado: true,
        onCambiarTexto: jest.fn(),
        onEnter: jest.fn(),
        onEnviar: jest.fn(),
        onSaltear: jest.fn(),
        ...extra,
    };
}

describe('ComposerBoxy: direcciones sugeridas (US-01)', () => {
    test('muestra cada sugerencia de Boxy como un botón de al menos 44 × 44 y tocarla la manda', async () => {
        const rechazo = interpretarRespuesta('origen', 'Av Santa Fe 3200, Palermmmo');
        const sugerencias = rechazo.resultado === 'rechazado' ? rechazo.sugerencias ?? [] : [];
        const elegir = jest.fn();
        await render(<ComposerBoxy {...props({ sugerencias, onElegirSugerencia: elegir })} />);

        const boton = screen.getByRole('button', { name: 'Usar Av. Santa Fe 3200, Palermo, CABA' });
        const estilo = StyleSheet.flatten(boton.props.style);
        expect(estilo.minHeight).toBeGreaterThanOrEqual(44);
        expect(estilo.minWidth).toBeGreaterThanOrEqual(44);
        expect(screen.getAllByRole('button', { name: /^Usar / })).toHaveLength(2);

        await fireEvent.press(boton);
        expect(elegir).toHaveBeenCalledWith('Av. Santa Fe 3200, Palermo, CABA');
    });

    test('sin sugerencias no muestra botones extra', async () => {
        await render(<ComposerBoxy {...props()} />);
        expect(screen.queryAllByRole('button', { name: /^Usar / })).toHaveLength(0);
    });
});
