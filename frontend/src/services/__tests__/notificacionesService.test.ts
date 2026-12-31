jest.mock('../api', () => ({ llamarApi: jest.fn() }));

import { destinoDeNotificacion } from '../notificacionesService';

describe('destinoDeNotificacion', () => {
    it('abre la documentación solo si sigue activa una sesión de chofer', () => {
        const aviso = { tipo: 'chofer.documento_por_vencer' };
        expect(destinoDeNotificacion(aviso, 'chofer')).toEqual({ ruta: 'Documentacion' });
        for (const rol of ['cliente', 'soporte', 'admin', undefined]) {
            expect(destinoDeNotificacion(aviso, rol)).toEqual({ ruta: 'Notificaciones' });
        }
    });
    it('una notificación de un envío abre su detalle', () => {
        expect(destinoDeNotificacion({ tipo: 'pago.aprobado', envioCodigo: 'TRK-1' }, 'cliente')).toEqual({
            ruta: 'DetalleEnvio',
            params: { codigo: 'TRK-1' },
        });
    });

    it('una oferta nueva lleva al chofer a sus ofertas', () => {
        expect(destinoDeNotificacion({ tipo: 'oferta.disponible', envioCodigo: 'TRK-2' }, 'chofer')).toEqual({ ruta: 'Chofer' });
    });

    it('un pedido eliminado no abre un detalle que ya no existe', () => {
        expect(destinoDeNotificacion({ tipo: 'envio.eliminado_sin_pago', envioCodigo: 'TRK-3' }, 'cliente').ruta).toBe('Notificaciones');
    });

    it('sin datos va a la bandeja', () => {
        expect(destinoDeNotificacion(null, 'cliente')).toEqual({ ruta: 'Notificaciones' });
        expect(destinoDeNotificacion({ tipo: 'cupon.por_vencer' }, 'cliente')).toEqual({ ruta: 'Cuponera' });
        expect(destinoDeNotificacion({ tipo: 'envio.mensaje', envioCodigo: 'TRK-9' }, 'chofer')).toEqual({ ruta: 'ChatEnvio', params: { codigo: 'TRK-9' } });
    });
});
