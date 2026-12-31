# Hoja de ruta hacia el lanzamiento

Ver el [plan de acción por entregas](plan-de-accion.md) para el orden de ejecución, responsables y criterios de avance. Esta lista conserva el detalle de configuración.

La tesis se aprobó el 23/12/2026. Este documento ordena lo que falta para
operar Logitrak comercialmente. El detalle de cada punto está en
[pendientes-logitrak.md](pendientes-logitrak.md) (los números entre paréntesis
son los de esa lista). Cada tarea dice quién la hace: **código** (se programa
en el repo) o **equipo** (cuentas, consolas, trámites o pagos).

## Fase 0. Base legal y comercial (en paralelo con las demás)

- [ ] Definir quién figura como responsable: monotributista o sociedad (27). **Equipo**
- [ ] Cargar sus datos en `frontend/src/constants/legal.ts` y hacer revisar términos y privacidad (27). **Equipo + código**
- [ ] Inscribir la base de datos en la Agencia de Acceso a la Información Pública (27). **Equipo**
- [ ] Definir la facturación de la comisión en ARCA (27). **Equipo**
- [ ] Comprar un dominio propio (17). **Equipo**

## Fase 1. Seguridad e infraestructura

- [x] Quitar el token largo de compatibilidad (11). **Código**, 26/12/2026
- [x] Auditoría de dependencias limpia y bloqueante en la CI. **Código**, 26/12/2026
- [x] Migrar la ruta y la distancia por calle a la Routes API (la Directions API quedó *legacy*). **Código**, 26/12/2026
- [ ] Restringir las claves de Google y borrar la de Directions vieja (8). **Equipo**
- [x] Secreto `EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY` del mapa de la Web App (8). **Equipo**, ya estaba desde el 03/12/2026
- [x] Crear una clave con la Routes API y cargarla en Render como `GOOGLE_DIRECTIONS_KEY` (20). **Equipo**, 30/12/2026: la primera cotización ya usó la distancia por calle
- [ ] Confirmar que ningún admin de producción tiene la contraseña igual al usuario (14). **Equipo**
- [ ] Activar Sentry en el backend, la app y la Web App (15). **Equipo**
- [ ] Health check de Render en `/api/salud/vivo` (16). **Equipo**
- [x] Proteger la rama `main`: exigir la CI en verde antes de mezclar. **Equipo**, 26/12/2026
- [ ] En Render, desplegar solo cuando la CI pasa (Settings > Auto-Deploy: *After CI checks pass*). **Equipo**
- [ ] Pasar Render a un plan pago (7) y armar un servicio de staging (16). **Equipo**

- [x] Incorporar el historial administrativo por cuenta y el indicador de segundo factor del equipo. **Código**
- [ ] Validar la migración de auditoría en producción, acordar la retención y ensayar recuperación del segundo factor. **Equipo**

## Fase 2. Mails

- [ ] Cuenta de Resend con el dominio verificado y `RESEND_API_KEY` en Render (17). **Equipo**
- [x] Confirmar el correo y sus cambios con enlaces de un solo uso (2). **Código**
- [x] Recuperar la contraseña con un link de un solo uso (25). **Código**
- [ ] Mandar el comprobante del envío por mail (17). **Código**

## Fase 3. Cobros y pagos reales

- [ ] Credenciales productivas de Mercado Pago y verificar los reembolsos (1). **Equipo + código**
- [ ] Verificar la firma del webhook con avisos reales (6). **Equipo**
- [ ] Después del piloto, evaluar MODO según demanda (21). **Equipo**
- [ ] Para el piloto, conciliar los pagos manuales con referencia única y doble control. **Equipo**
- [ ] Después del piloto, evaluar un proveedor de transferencias a CBU/CVU para pagar a los choferes (22). **Equipo + código**
- [ ] Factura de la comisión a cada envío. **Código**, después de la fase 0

## Fase 4. App en las tiendas

- [ ] Build nativo nuevo y pruebas en el teléfono: cámara, GPS en segundo plano, chat y prueba de vida (13, 18, 19, 26). **Equipo + código**
- [ ] Publicar en Play Store (4, [mobile/play-store.md](mobile/play-store.md)). **Equipo**
- [ ] Cuenta de Apple Developer, push en iOS y App Store (4). **Equipo**

## Fase 5. Identidad

- [ ] Comparación facial en el servidor (9). **Código + equipo**
- [ ] Validación con RENAPER mediante un proveedor (23). **Equipo + código**

## Fase 6. Producto

- [ ] Reemplazar el contenido de demostración de la portada por datos reales (28). **Código**
- [ ] Tickets de las [pruebas de usabilidad](qa/pruebas-de-usabilidad.md#4-backlog). **Código**
- [ ] Deuda técnica: partir `cotizarSync` y bajar los avisos de ESLint. **Código**
- [ ] Sesión web con cookie `HttpOnly` cuando la API y la app compartan dominio (10). **Código**

## Fase 7. Piloto

- [ ] Elegir una zona de AMBA, sumar pocos comercios con envíos frecuentes y reclutar choferes para esa zona.
- [ ] Medir tiempo hasta la asignación, tasa de aceptación, entregas a tiempo, reclamos y repetición.
