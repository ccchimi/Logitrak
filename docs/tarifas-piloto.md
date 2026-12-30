# Tarifas para validar en el piloto de CABA

Revisión del 30/12/2026. Las referencias públicas pueden cambiar. Confirmar costos en las cuentas antes del primer cobro. Ninguno de estos mínimos modifica el cotizador.

## Decisión propuesta

Tras desplegar la migración 1795110000000 y la API, el administrador puede abrir Gestión financiera → Tarifas y comisiones. La versión inicial mantiene los cuatro mínimos en cero y el 78 % para el chofer. El simulador es independiente y sus ejemplos no se publican.

1. Ingresar los mínimos en pesos enteros, múltiplos de $50, y el porcentaje del chofer con hasta dos decimales. La comisión bruta de Logitrak es el complemento antes del redondeo y los gastos.
2. Indicar el motivo y revisar las cuatro unidades. Un camión sin mínimo podría resultar más barato que una moto con mínimo. El piso se compara después del ajuste dinámico y antes de aplicar cupones.
3. Publicar y comprobar la nueva versión. Si otra persona publicó primero, recargar y revisar de nuevo. La pantalla muestra las últimas veinte versiones. Para revertir, publicar otra versión con los valores anteriores y registrar el motivo.
4. Comprobar una cotización nueva y una anterior. El servidor conserva las condiciones de cada cotización al guardarla, incluso si se confirma o asigna más tarde. Los registros anteriores a la migración conservan el 78 %. El cambio no prorroga cotizaciones vencidas.

Mantener provisionalmente el 78 % al chofer, redondeado a $50. Ensayar los siguientes mínimos por viaje exclusivo sin espera, ayudante, peajes ni retorno. El ejemplo actual usa un bulto de 1 kg facturable a 5 km, sin recargos ni ajuste dinámico, forzando cada vehículo para comparar. Boxy normalmente elige el más económico compatible.

| Vehículo | Ejemplo actual ARS | Mínimo a probar ARS | Chofer ARS | Margen a ese mínimo ARS |
|---|---:|---:|---:|---:|
| Moto | 2.650 | 15.000 | 11.700 | 1.802,10 |
| Utilitario | 5.200 | 35.000 | 27.300 | 4.604,90 |
| Furgón | 8.900 | 55.000 | 42.900 | 7.407,70 |
| Camión de hasta 12 t | 15.950 | Cotización manual | Pendiente | Pendiente |

Los mínimos son hipótesis. [Mensajería DN](https://mensajeriaenmotodn.com.ar/tarifas-mensajeria-en-moto/) publica $17.000 por 3 a 8 km en CABA. [Fletes Baires](https://fletesbaires.com/) informa $40.000 de viaje mínimo y valores de $50.000 a $60.000 para furgones con mínimo de dos horas. Comparar duración, capacidad y punto de inicio antes de igualar precios. Pedir tres presupuestos de camión con carga, recorrido y espera equivalentes.

## Qué deja cada pedido

Hipótesis de caja para cobro inmediato en provincia de Buenos Aires del vendedor, independientemente de dónde se entrega. Según [Point Web](https://pointweb.com.ar/herramientas/calculadora-mercado-pago/) y [DP Tienda Online](https://dptiendaonline.com/calculadora-cuotas-sin-interes-mercado-pago/), modelar 6,60 % más IVA (7,986 %), o 6,29 % más IVA (7,6109 %) para CABA. Fuentes secundarias. Confirmar modalidad Checkout, jurisdicción, plazo y costo efectivo con una liquidación de Mercado Pago. El plazo debe ser compatible con el pago a choferes a 72 h o requerirá capital de trabajo.

Descontamos $300 variables por viaje solo para comparar. Con $500.000 fijos hipotéticos, a $15.000 se necesitan 278 viajes al mes. A $2.650 quedan $88,37 por viaje y se necesitan 5.659. No considerar el margen como ganancia neta.

```sh
node backend/scripts/margen.mjs 15000 7.986 300 500000 300
node backend/scripts/margen.mjs 15000 7.6109 300 500000 300
```

## Presupuesto técnico de referencia

| Servicio | Costo publicado | Alcance |
|---|---:|---|
| [Render](https://render.com/hosting/static-sites) | Desde USD 7/mes | Un servicio de 512 MB. Medir memoria bajo carga |
| [Supabase](https://supabase.com/kb/faqs/platform/database-only-cost) | USD 25/mes | Pro, un proyecto Micro dentro de cuotas |
| [Resend](https://resend.com/pricing) | USD 0 | Hasta 3.000 correos/mes y 100/día |
| [Google Routes](https://developers.google.com/maps/billing-and-pricing/pricing) | 10.000 eventos gratuitos por mes por SKU Essentials de Compute Routes, luego USD 5 por mil en el primer tramo | Contar recotizaciones. Mapas, Places y geocodificación se miden aparte |
| [NIC Argentina](https://nic.ar/es/dominios/dominios_y_aranceles) | ARS 8.500/año | .com.ar |
| [Google Play](https://support.google.com/googleplay/android-developer/answer/6112435) | USD 25 una vez | Si aún no existe cuenta |
| [Apple Developer](https://developer.apple.com/get-started/) | USD 99/año | Si se publica en iOS |

Piso mensual para producción web con un backend y una base: USD 32 al cambio efectivo de pago más ARS 708,33 de dominio prorrateado. Agregar staging, excedentes, monitoreo, SMS, validación de identidad, seguros, contador, impuestos, personal, publicidad y soporte según factura o cotización. No sumar dos veces gastos incluidos en los $300 supuestos.

Antes de habilitar cada vehículo, registrar diez recorridos con horas de espera, kilómetros sin carga, combustible y mantenimiento del chofer, precio aceptado, cupones y costo real de cobro. Comparar margen por hora para ambas partes. Aplicar el mínimo después de elegir el vehículo con su precio final y verificar paridad entre frontend y backend, cupones y liquidaciones. Revisar semanalmente durante el piloto.
