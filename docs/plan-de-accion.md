# Logitrak | Plan de acción comercial

Inicio del plan el 30/12/2026. Usar junto con [configuración de lanzamiento](lanzamiento.md) y [pendientes técnicos](pendientes-logitrak.md). Marcar cada tarea con evidencia de prueba o decisión registrada, sin adjuntar datos personales ni credenciales.

Los tiempos estiman esfuerzo por tarea para una persona, sin esperas de proveedores. Avanzar por dificultad dentro de cada etapa. Empezar hoy las gestiones externas aunque la integración venga después.

## 1. Primeros cambios · horas a dos días por tarea

- [x] Producto. Identificar la demo al entrar y retirar la promesa de entrega sin demoras del encabezado.
- [x] Desarrollo. Simular margen por viaje y punto de equilibrio con el mismo redondeo que las ofertas.
- [x] Finanzas. Simular en el panel el margen, la proyección mensual y los viajes necesarios para cubrir costos. Solo para usuarios con permiso de gestionar pagos. Los valores son ejemplos locales.
- [x] Administración. Publicar mínimos y porcentaje del chofer con validación en el servidor, historial y vigencia para nuevas cotizaciones. Pruebas en AdminDashboardScreen y en la integración de tarifas.
- [x] Producto. Retirar de la portada cifras, logos, testimonios, cobertura, precios, seguros y servicios ficticios. Revisar FAQ y pie. Ocultar planes en cuentas sin suscripción.
- [x] QA. Probar acceso, registro y privacidad en la portada simulando 360 px con texto al doble y 1440 px con texto normal.
- [ ] QA. Revisar visualmente recortes, contraste y legibilidad en web y teléfono antes de difundir.
- [x] Desarrollo. Implementar mínimos por vehículo, comparar importes finales y mostrar el ajuste en el desglose. Mantener los mínimos en cero hasta validar precios.
- [ ] Operaciones. Validar los cuatro vehículos, cupones y liquidaciones antes de activar mínimos. Verificar el despliegue de la API y la migración de tarifarios.
- [x] Desarrollo. Consultar actividad y compatibilidad de la flota antes del pago. Revalidar en tarjeta y checkout.
- [ ] Operaciones. [Probar la disponibilidad en teléfonos y activar el control](disponibilidad-prepago.md) después de actualizar la aplicación de choferes.
- [x] Finanzas. Preparar [escenarios de tarifas y gastos](tarifas-piloto.md) para validar con choferes y comercios.
- [ ] Comercial. Elegir una zona, franjas, vehículos y cargas admitidas. Entrevistar a cinco comercios sobre sus últimos diez envíos, costo, demoras, reclamos y disposición a repetir. Consultar a diez choferes por horarios y costo mínimo con regreso vacío. Registrar compromisos por franja.
- [ ] Operaciones. Designar responsable y suplente para soporte, transferencias y devoluciones. Ensayar un pedido sin chofer y uno con destinatario ausente sin mover fondos.

### Cómo evaluar una tarifa

Desde la raíz, ingresar tarifa en pesos, comisión porcentual de pasarela, otros costos variables por viaje, costos fijos mensuales y cantidad mensual de viajes. Usar punto decimal.

```sh
node backend/scripts/margen.mjs 15000 6 300 500000 300
```

Ejemplo hipotético sin descuentos. De $15.000 salen $11.700 al chofer, $900 de pasarela y $300 variables. Quedan $2.100 por viaje. Con $500.000 fijos se cubren costos desde 239 viajes y con 300 quedan $130.000 antes de conceptos omitidos. Repetir por vehículo y zona con costos verificados. Incluir soporte, seguros, promociones e incidentes estimados en variables cuando corresponda. Comparar con el ingreso por hora del chofer descontando combustible y desgaste.

## 2. Gestiones externas · iniciar en paralelo

- [ ] Dirección y asesores. Definir titular, CUIT, contratos, facturación de comisiones en ARCA, privacidad, tratamiento de DNI, biometría y ubicación, conservación y trámites aplicables ante AAIP. Completar datos legales y registrar la revisión de términos y arrepentimiento.
- [ ] Operaciones y aseguradora. Acordar límites, exclusiones, robo, daño, pérdida e indemnización. Documentar quién responde y cómo reclamar en cada caso.
- [ ] Infraestructura. Gestionar dominio, correo, Render, Supabase, Sentry, Mercado Pago y cuentas de tiendas. Registrar responsables y costos, guardar secretos únicamente en los servicios correspondientes.

## 3. Preparar el piloto · dos a cinco días por bloque técnico

- [ ] Infraestructura. Restringir claves de Google, retirar las viejas, revisar administradores y acceso a documentos. Preparar staging aislado, despliegue tras CI, capacidad de Render, monitor externo y alertas de Sentry sin datos sensibles. Probar caída, reversión y restauración de respaldo en entorno aislado.
- [x] Cuentas. Implementar verificación del correo guardado y recuperación con enlace de un uso. Un cambio de dirección exige verificarla otra vez.
- [ ] Operaciones. [Configurar y probar la entrega de enlaces](correo-acceso.md) en una bandeja controlada.
- [x] Cuentas. Confirmar los reemplazos de correo del perfil mediante enlace de un uso y contraseña. Sincronizar la ficha de chofer al confirmar.
- [x] Cuentas. Registrar en la misma transacción los cambios de rol, ediciones de perfil por administración, emisión de contraseñas temporales y restablecimiento del segundo factor. Desde la migración 1795150000000, un administrador activo puede consultar `GET /api/admin/usuarios/:id/auditoria` en páginas de 50, pasando `?antes=` con el valor de `siguiente` hasta recibir null. Se registran los nombres de los campos editados y los roles, sin credenciales ni valores del perfil.
- [x] Cuentas. Consultar el historial administrativo desde la edición de usuario y mostrar la cobertura del segundo factor del equipo en Usuarios.
- [ ] Cuentas. Definir la retención de auditoría, completar el alta del segundo factor y ensayar la recuperación antes de exigirlo. Confirmar cambios de teléfono y habilitar la cookie HttpOnly cuando lo permita el dominio.
- [x] Choferes. Abrir Mi documentación desde los avisos de vencimiento, ordenar fechas próximas y descartar avisos en cola de documentos reemplazados.
- [ ] Operaciones. Revisar documentación de choferes y vencimientos. Probar cámara, GPS en segundo plano, chat, prueba de vida y push en Android real. Confirmar bloqueo de chofer no habilitado. Definir cuándo incorporar comparación facial en servidor y validación externa de identidad con revisión de privacidad previa.
- [ ] Entregas. Verificar PIN y foto existentes, registrar hora, ubicación y receptor según necesidad. Generar comprobante descargable y por correo. Evaluar firma opcional. Comprobar que solo las partes autorizadas accedan.
- [ ] QA. Repetir pruebas de usabilidad pendientes, carga y rendimiento móvil. Reducir avisos de lint y dividir cotizarSync con pruebas de equivalencia antes de tocar tarifas.

## 4. Dinero y contingencias · una a dos semanas de integración

- [ ] Pagos. Probar primero en pruebas y luego con operación real autorizada de bajo importe. Verificar firma, avisos repetidos y fuera de orden, pago rechazado, cancelación, vencimiento sin chofer, reintegro fallido y reintento. Cerrar al conciliar cada movimiento con la pasarela sin duplicados.
- [x] Finanzas. Consultar en Gestión financiera la auditoría de devoluciones administrativas, pagos manuales y anulaciones de liquidaciones, y publicaciones de tarifas. Desde la migración 1795160000000 se registran operaciones confirmadas en la base, incluidas devoluciones pendientes, sin reconstruir el pasado. Excluye transferencias automáticas, intentos revertidos y datos bancarios.
- [ ] Finanzas. Conciliar diariamente cobro, comisión, factura, devolución y liquidación. Para el piloto manual, verificar beneficiario, referencia y comprobante antes de marcar pagado. Probar el plazo configurado y evitar el doble pago.
- [ ] Soporte. Documentar evidencia, responsable, plazo, comunicación y cierre para daño, extravío, ausencia, peso incorrecto, cancelación, cobro erróneo y reintegro parcial. Ensayar cada caso y registrar saldos pendientes.

**Condición para cobrar en el piloto.** Completar las etapas 1 a 4 aplicables, confirmar cobertura y soporte por franja, conciliar la prueba real y resolver cualquier incidente crítico. Si falla la asignación o no se puede verificar una devolución, pausar nuevos cobros en la zona afectada.

## 5. Piloto cerrado · dos a cuatro semanas de observación

Meta inicial de cinco comercios, diez choferes y cien pedidos pagos en una zona de AMBA. Revisar tras 10, 30 y 100 pedidos. Registrar también los cancelados para evitar sesgos.

| Indicador | Cálculo | Meta propuesta |
|---|---|---|
| Asignación | Asignados / pagos | ≥ 90 % |
| Espera | Media de minutos desde pago hasta aceptación entre asignados | < 3 |
| Puntualidad | Entregados en plazo / entregados con plazo acordado | ≥ 95 % |
| Cancelación y reclamos | Pedidos afectados por cada motivo / pagos | < 5 % y < 3 % respectivamente |
| Satisfacción | Promedio y cantidad de calificaciones | ≥ 4,5 de 5 |
| Finanzas | Liquidaciones correctas / vencidas y margen por zona | 100 % y margen positivo |
| Repetición | Comercios con segundo pedido dentro de 30 días / comercios con 30 días observados | Revisar antes de ampliar |

Si falta oferta, reducir zona u horarios antes de invertir en publicidad. Si falla el margen, revisar tarifas y costos. Abrir web y Play Store tras revisar metas, incidencias y saldos. Incorporar App Store después de probar APNs y permisos en iPhone.

## 6. Crecimiento · sprints de una a tres semanas por incremento

Priorizar según evidencia del piloto. Probar cada incremento con un comercio antes de extenderlo.

1. Disponibilidad previa al pago por zona y vehículo, aviso y programación cuando falten choferes. Comparar cancelaciones antes y después. Enlace de seguimiento limitado, revocable y con vencimiento para compartir por WhatsApp.
2. Panel financiero por zona y vehículo con ingresos, cupones, pasarela, reintegros, pagos pendientes, costos y margen. Cuadrar con el cierre mensual. Convertir los protocolos de soporte en expedientes con evidencias y trazabilidad.
3. Logitrak Empresas con agenda, múltiples retiros, empleados con permisos, carga Excel/CSV validada, seguimiento conjunto, reportes, tarifas por volumen y facturación consolidada. Probar importación repetida sin duplicados y aislamiento entre empresas.
4. Automatizar transferencias CBU/CVU y evaluar MODO según volumen. Verificar conciliación y recuperación ante cortes antes de retirar el control manual.
5. API comercial, Tiendanube, WooCommerce y WhatsApp Business. Validar pedido, actualización, cancelación y reintento por integración.
6. Múltiples paradas y optimización de flota con ventanas horarias, capacidad, precio y comprobante por destino. Comparar kilómetros y costo por entrega con rutas individuales.
7. Con suficiente historial, comparar predicción de demanda, mapas de calor y tarifas dinámicas con una referencia simple. Evaluar referidos, fidelización, Plus y seguros opcionales por margen y repetición. Ampliar Boxy con respuestas basadas en cobertura y condiciones verificadas.
