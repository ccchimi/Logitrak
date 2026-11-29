import {
    formatearNumeroTarjeta,
    formatearVencimiento,
    luhnValido,
    marcaPorPrefijo,
    resumenErrores,
    validarTarjeta,
    type DatosTarjeta,
} from '../tarjeta';

// Tarjetas de prueba públicas (Mercado Pago y las de ejemplo de cada marca).
const VISA = '4509 9535 6623 3704';
const VISA_MAL = '4509 9535 6623 3705';
const AMEX = '3782 8224 6310 005';
const AHORA = new Date(2026, 10, 27, 12, 0, 0);

const completa: DatosTarjeta = { numero: VISA, titular: 'APRO', vencimiento: '11/30', cvv: '123' };
const validar = (cambios: Partial<DatosTarjeta>, completo = false) =>
    validarTarjeta({ ...completa, ...cambios }, { completo, ahora: AHORA });

describe('validación de la tarjeta al escribirla (US-03)', () => {
    test('una tarjeta bien cargada no tiene errores', () => {
        expect(validar({}, true)).toEqual({});
        expect(validar({ numero: AMEX, cvv: '1234' }, true)).toEqual({});
    });

    test('Luhn: detecta un dígito cambiado', () => {
        expect(luhnValido(VISA)).toBe(true);
        expect(luhnValido(VISA_MAL)).toBe(false);
        expect(luhnValido('4111')).toBe(false);
    });

    test('mientras se escribe no marca un número incompleto, pero sí uno completo que falla Luhn', () => {
        expect(validar({ numero: '4509 95' }).numero).toBeUndefined();
        expect(validar({ numero: VISA_MAL }).numero).toMatch(/no es válido/);
    });

    test('marca enseguida un número que no empieza como ninguna marca aceptada', () => {
        expect(validar({ numero: '6' }).numero).toBeUndefined();
        expect(validar({ numero: '60' }).numero).toMatch(/Visa, Mastercard y American Express/);
    });

    test('al pagar, también marca lo que falta', () => {
        const errores = validar({ numero: '4509 9535', titular: ' ', vencimiento: '11', cvv: '1' }, true);
        expect(errores.numero).toMatch(/faltan dígitos/);
        expect(errores.titular).toBeDefined();
        expect(errores.vencimiento).toMatch(/MM\/AA/);
        expect(errores.cvv).toMatch(/3 dígitos, al dorso/);
        expect(validar({ numero: '' }, true).numero).toBe('Ingresá el número de tarjeta.');
    });

    test('Visa de 13 dígitos se acepta al pagar', () => {
        expect(validar({ numero: '4222222222222' }, true).numero).toBeUndefined();
    });

    test('vencimiento: mes imposible al escribirlo y tarjeta vencida', () => {
        expect(validar({ vencimiento: '13' }).vencimiento).toBe('El mes tiene que ir de 01 a 12.');
        expect(validar({ vencimiento: '10/26' }).vencimiento).toBe('La tarjeta está vencida.');
        expect(validar({ vencimiento: '11/26' }).vencimiento).toBeUndefined();
    });

    test('el CVV depende de la marca', () => {
        expect(validar({ numero: AMEX, cvv: '123' }, true).cvv).toMatch(/4 dígitos, en el frente/);
        expect(validar({ cvv: '1234' }).cvv).toBe('El código de seguridad tiene 3 dígitos.');
    });

    test('ningún mensaje repite los dígitos de la tarjeta', () => {
        const mensajes = [
            ...Object.values(validar({ numero: VISA_MAL }, true)),
            ...Object.values(validar({ numero: '4509 9535' }, true)),
        ].join(' ');
        expect(mensajes).not.toMatch(/\d{4}/);
    });

    test('formato: grupos de 4, Amex corta en 15 y vencimiento con barra', () => {
        expect(formatearNumeroTarjeta('4509953566233704999')).toBe(VISA);
        expect(formatearNumeroTarjeta('3782822463100059')).toBe(AMEX);
        expect(formatearVencimiento('1130')).toBe('11/30');
        expect(marcaPorPrefijo('22')).toBe('mastercard');
    });

    test('Mastercard: acepta los rangos 51–55 y 2221–2720 y rechaza el resto', () => {
        expect(validar({ numero: '5555 5555 5555 4444' }, true).numero).toBeUndefined();
        expect(validar({ numero: '2223 0000 4841 0010' }, true).numero).toBeUndefined();
        // 2721: pasa Luhn pero queda fuera del rango de la marca.
        expect(validar({ numero: '2721 0000 0000 0004' }, true).numero).toMatch(/no es válido/);
    });

    test('resumen para el aviso general', () => {
        expect(resumenErrores({})).toBeNull();
        expect(resumenErrores({ cvv: 'x' })).toBe('Revisá el código de seguridad.');
        expect(resumenErrores({ vencimiento: 'x', numero: 'x', cvv: 'x' })).toBe(
            'Revisá el número, el vencimiento y el código de seguridad.',
        );
    });
});
