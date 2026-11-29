import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import AppShell from '../AppShell';

// El contenedor común de las pantallas, en el ancho de un teléfono (el de las
// pruebas es de 750 px, menos que los 900 del escritorio).
jest.mock('../../services/authService', () => ({
    obtenerUsuarioSesion: () => ({ id: 1, usuario: 'ana', rol: 'cliente', nombreCompleto: 'Ana Gómez' }),
}));
jest.mock('../Campana', () => () => null);
jest.mock('../../services/permisos', () => ({ NOMBRE_ROL: { cliente: 'Cliente' } }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

function navegacion(puedeVolver = true) {
    return { navigate: jest.fn(), goBack: jest.fn(), canGoBack: jest.fn(() => puedeVolver) };
}

async function mostrar(ruta: string, nav = navegacion()) {
    await render(
        <AppShell navigation={nav} route={{ name: ruta }}>
            <Text>Contenido</Text>
        </AppShell>,
    );
    return nav;
}

describe('AppShell en el teléfono', () => {
    test('en el chat del envío, Boxy y Soporte no hay barra de abajo: taparía el campo para escribir', async () => {
        for (const ruta of ['ChatEnvio', 'SolicitudEnvio', 'Soporte']) {
            await mostrar(ruta);
            expect(screen.queryByLabelText('Navegación principal')).toBeNull();
        }
        await mostrar('Perfil');
        expect(screen.getByLabelText('Navegación principal')).toBeOnTheScreen();
    });

    test('una pestaña vuelve a la pantalla abierta en lugar de apilar otra copia', async () => {
        const nav = await mostrar('Perfil');
        await fireEvent.press(screen.getByRole('tab', { name: 'Cuponera' }));
        expect(nav.navigate).toHaveBeenCalledWith('Cuponera', undefined, { pop: true });
    });

    test('la flecha vuelve a la pantalla anterior y, si no hay, al panel', async () => {
        const nav = await mostrar('ChatEnvio');
        await fireEvent.press(screen.getByRole('button', { name: 'Volver' }));
        expect(nav.goBack).toHaveBeenCalled();

        const directo = await mostrar('ChatEnvio', navegacion(false));
        await fireEvent.press(screen.getByRole('button', { name: 'Volver' }));
        expect(directo.navigate).toHaveBeenCalledWith('Home', undefined, { pop: true });
    });

    test('el contenido deja al final el lugar de la barra, así nada queda tapado', async () => {
        await mostrar('Perfil');
        const contenido = screen.getByText('Contenido').parent;
        expect(Number(StyleSheet.flatten(contenido?.props.style)?.paddingBottom)).toBeGreaterThan(0);
    });
});
