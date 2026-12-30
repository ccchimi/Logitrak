# Disponibilidad antes del pago

Aplicar la migración 1795120000000 y actualizar la app de los choferes antes de habilitar el control. Sin la variable de entorno se mantiene el comportamiento de cobro anterior.

## Prueba en staging

1. Configurar `DISPONIBILIDAD_PREPAGO=true` en el servidor de pruebas y reiniciarlo. Usar cuentas de prueba y pagos simulados.
2. Abrir la consola de un chofer habilitado con moto, sin viajes en curso. Mantener la app en primer plano y el interruptor encendido. Se envía una señal cada 15 segundos que vence a los 45 segundos.
3. Desde otra cuenta, abrir el pago de un envío liviano. Debe aparecer el aviso de vehículo compatible. Una carga de 20 kg debe quedar bloqueada si solo hay motos.
4. Pausar al chofer después de abrir la pantalla de pago. Al iniciar un cobro nuevo, tarjeta y checkout deben responder 409 con `sin_chofer_disponible` antes de reservar el cupón o invocar la pasarela.
5. Reactivar y actualizar el estado del pedido. Verificar también la pérdida de red durante más de 45 segundos, un viaje en curso y documentación vencida o rechazada. Los reintentos con la misma clave de un pago ya registrado conservan su resultado.
6. Validar con teléfonos reales antes de activar en producción. Para desactivar, quitar la variable y reiniciar la API.

## Alcance

El control usa las mismas reglas de capacidad y documentación que las ofertas. Comprueba actividad reciente en la consola. No reserva al chofer, no mide cercanía y no anula enlaces de pago emitidos anteriormente. Un chofer puede dejar de estar disponible después de abrir la pasarela. Mantener el circuito de vencimiento y reintegro. Antes de ampliar el piloto, incorporar zonas de retiro y medir rechazos por falta de flota.
