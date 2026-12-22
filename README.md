# Logitrak

Logitrak es una plataforma de logística de última milla que conecta a quienes necesitan enviar una carga con los choferes que pueden transportarla. Permite cotizar con Boxy, crear un pedido, pagarlo, asignarlo a un chofer y seguir sus avances hasta la entrega.

La aplicación comparte una base de código para **web, Android e iOS**, desarrollada con Expo, React Native y TypeScript. Consume una API REST de Node.js y Express, con PostgreSQL en Supabase.

| Servicio | Dirección o tecnología |
|---|---|
| Web App | [ccchimi.github.io/Logitrak](https://ccchimi.github.io/Logitrak/) — GitHub Pages |
| API | [logitrak.onrender.com](https://logitrak.onrender.com) — Render |
| Salud de la API | [GET /api/salud](https://logitrak.onrender.com/api/salud) |
| Base de datos | PostgreSQL en Supabase |
| Archivos privados | Supabase Storage, bucket privado con links firmados |
| Builds móviles | Expo Application Services (EAS Build) |

Render despliega la API automáticamente con cada push a `main`; la Web App se publica con el workflow [`web.yml`](.github/workflows/web.yml).

## Estado del proyecto (21/12/2026)

Versión presentada en el final del Seminario Final (23/12/2026).

| | |
|---|---|
| **Web App** | [ccchimi.github.io/Logitrak](https://ccchimi.github.io/Logitrak/) |
| **App para Android** | [Logitrak-1.0.0.apk](https://github.com/ccchimi/Logitrak/releases/download/v1.0.0-tesis/Logitrak-1.0.0.apk) ([Release v1.0.0-tesis](https://github.com/ccchimi/Logitrak/releases/tag/v1.0.0-tesis)) |
| **Entregables** | [Análisis, diseño, pruebas, Gantt y manual de usuario](docs/seminario/README.md) |
| **Pruebas automáticas** | 998 en la app y 497 en el backend, en la CI de cada push |
| **Carga de la Web App en el celular** | 2,4 a 2,7 s ([medición](docs/qa/medicion-de-calidad.md), sección 8) |
| **Concurrencia** | 200 usuarios a la vez por debajo de 3 s en una API local ([pruebas de carga](docs/qa/pruebas-de-carga.md)) |
| **Pagos** | Mercado Pago con credenciales de prueba: no hay cobros reales |

**Lo último que se sumó (diciembre de 2026):**

- **Planes** Free, Plus, Pyme y A medida en la portada y dentro de la app: el cliente ve su plan actual en la barra superior y en Mi Perfil, con un comparador. El Free lleva al registro y los pagos de los otros planes figuran como "próximamente".
- **Checkout** con resumen, cuponera integrada (el descuento se valida antes de pagar) y la actividad de pagos de cada envío, para retomar un pago pendiente.
- **Conversaciones** unificadas entre Boxy, Soporte y el chat del envío, sin perder el borrador si falla el envío.
- **Boxy** rechaza lo que Logitrak no transporta: personas, animales vivos, armas, drogas y dinero en efectivo.
- **Envíos** con el próximo paso destacado, estados de pago y de búsqueda de chofer separados, y pedidos pendientes que se pueden retomar.
- **Documentación del chofer:** licencia con la categoría que pide su vehículo, cédula, seguro con uso comercial, VTV/RTO, certificado de antecedentes y constancia de ARCA, con revisión del equipo, avisos antes de cada vencimiento y bloqueo de ofertas si algo falta, vence o se rechaza.
- **Choferes:** cuenta de cobro (CBU/CVU) con liquidaciones por viaje, que se pagan 72 h después de la entrega, y estadísticas por período.
- **Avisar un problema:** desde el viaje en curso, el chofer abre Soporte con el envío ya cargado, elige el motivo (dirección, cliente ausente, carga, vehículo u otro) y el aviso pasa directo a una persona del equipo.
- **Panel del equipo** reorganizado: indicadores primero y una bandeja de pendientes con devoluciones, pagos a choferes y pedidos de arrepentimiento.
- **Legales:** términos, privacidad, aceptación en el registro, botón de arrepentimiento y página para eliminar la cuenta.
- **Diseño:** paleta oscura y esquinas unificadas, foco visible, movimiento reducido y portada adaptada a la orientación de la pantalla.
- **Postulación:** guía de identidad, permiso de cámara, escaneo del DNI desde el teléfono más robusto y, si la cámara no lee el código, la opción de subir una foto del DNI (se lee el mismo código y se cruzan los mismos datos).
- **Ícono** de Boxy en la app, en Android y en la pestaña de la web.

## Funcionalidades y roles

El sistema tiene cuatro roles. Los permisos efectivos se comprueban en el backend; ocultar una acción en la interfaz no reemplaza esa autorización.

| Rol | Acceso y funciones principales |
|---|---|
| `cliente` | Se registra en la aplicación aceptando los términos y la política de privacidad. Cotiza con Boxy, crea y paga pedidos (con cupones de descuento en el checkout), retoma pagos pendientes, consulta seguimiento, historial, cupones, notificaciones y soporte, y califica al chofer cuando recibe el envío. Puede descargar sus datos, eliminar su cuenta y pedir el arrepentimiento de una compra. |
| `chofer` | Se obtiene mediante la postulación, la verificación de identidad y la documentación que pide la normativa argentina (licencia, cédula, seguro, VTV/RTO, antecedentes penales y ARCA), que renueva desde Mi documentación. Consulta las ofertas que su vehículo puede llevar (peso facturable, bultos, volumen y capacidad especial, con las mismas reglas que usó el cotizador), lleva un viaje a la vez, registra avances, avisa problemas del viaje a soporte y confirma entregas. Ve su promedio de calificaciones y los comentarios de los clientes, sus estadísticas por período y, en Cobros, su cuenta bancaria y lo que se le liquida por cada viaje. |
| `soporte` | Lo asigna un administrador. Accede al panel operativo, consulta envíos, usuarios, cotizaciones y pagos; atiende consultas y puede desbloquear un PIN de entrega. |
| `admin` | Si la base no tiene ningún admin, el primero se crea al arrancar con `ADMIN_INICIAL_USUARIO` y `ADMIN_INICIAL_CONTRASENA`; los demás los nombra otro administrador desde Usuarios. Tiene las capacidades de soporte y permisos adicionales sobre reembolsos, pagos a choferes, roles, edición de los datos de otras cuentas, documentación y mantenimiento. |

El panel del equipo muestra los indicadores de las últimas 24 horas, la serie de pedidos por día y las alertas, todo calculado en el servidor (`GET /api/envios/panel`). Una bandeja de pendientes agrupa la documentación de choferes para revisar (aprobar o rechazar con motivo), las devoluciones que hay que hacer a mano, los pagos a choferes para transferir y los pedidos de arrepentimiento. Desde ahí se consultan todos los pedidos con filtros, orden y paginación del lado del servidor, y se administra el listado de usuarios con búsqueda y filtros: el admin corrige los datos de otras cuentas y soporte genera las contraseñas temporales de recuperación.

La aplicación también incluye una página pública de presentación (con los planes Free, Plus, Pyme y A medida), acceso y registro, recuperación de contraseña, Mi Perfil, preferencias de tema, notificaciones, la postulación de choferes y las páginas legales: términos, privacidad, botón de arrepentimiento y eliminación de la cuenta ([legal.md](docs/legal.md)).

## Circuito de un envío

1. **Cotización.** Boxy interpreta direcciones y carga en el dispositivo y propone vehículo y tarifa con una distancia estimada entre localidades. El backend recalcula el importe con una versión empaquetada del mismo cotizador y, si tiene la clave de Google Directions, con la distancia por calle; el precio que manda la app nunca se toma como válido.
2. **Pedido y pago.** Al confirmar se crea un envío pendiente, con vencimiento para el pago. El pago aprobado habilita la oferta para la flota.
3. **Asignación.** El envío se ofrece solo a los choferes cuyo vehículo admite el peso facturable, los bultos, el volumen y la capacidad especial que pide la carga (las mismas reglas del cotizador). Lo toma el primero que acepta, y cada chofer lleva un viaje a la vez.
4. **Seguimiento.** El chofer registra hitos del viaje; el cliente consulta estados, datos del chofer, historial de eventos y una ruta en el mapa. Mientras lleva el envío, la app del chofer comparte su ubicación GPS (con la app abierta y, si el chofer lo activa, también minimizada) y el cliente lo ve moverse en el mapa, con la antigüedad de la última posición. Solo se guarda la última posición del viaje en curso y se borra al terminar. Mientras el envío está asignado o en viaje, cliente y chofer conversan en el chat del envío, con texto y fotos; al terminar, la conversación queda para leer. Realtime complementa las consultas periódicas de estados, eventos, ubicación y mensajes cuando está configurado.
5. **Entrega.** Se confirma mediante el PIN del receptor y una foto de comprobante. Hay un límite de intentos y un mecanismo de desbloqueo para soporte y administración. Desde que el envío está pago, el cliente descarga un comprobante en PDF con el envío, el pago y la entrega.
6. **Eventos y avisos.** El servidor registra eventos en un outbox y los procesa para generar notificaciones y solicitar envíos push cuando corresponde.
7. **Cobro del chofer.** La entrega genera una liquidación con lo que le corresponde (la tarifa menos la comisión). A las 72 h, si no hay un reclamo abierto, se le transfiere a su CBU/CVU con el proveedor configurado o, mientras no lo haya, el admin la transfiere desde el banco y la registra en el panel.

Los estados principales de los envíos son `pendiente`, `asignado`, `en_viaje`, `entregado` y `cancelado`. El estado del pago se registra por separado.

### Pedidos impagos, falta de chofer y compensaciones

- **Pedido sin pagar:** el plazo predeterminado es de 5 minutos (`MINUTOS_PARA_PAGAR`). Después del vencimiento, la API rechaza nuevos pagos sobre ese pedido y un trabajo del servidor puede eliminarlo. La limpieza contempla un minuto de gracia, barridos periódicos y comprobación de pagos en curso; no ocurre necesariamente en el segundo exacto del vencimiento.
- **Pedido pagado sin chofer:** la oferta vence por defecto a los 5 minutos (`MINUTOS_ESPERA_CHOFER`). El servidor intenta reembolsarlo y registra el resultado. Un error de la pasarela puede requerir reintentos o revisión; la cancelación no garantiza por sí sola que el dinero ya haya sido devuelto.
- **SLA de retiro:** el plazo comprometido se calcula desde el pago, con el tiempo estimado de llegada al retiro y un margen urbano o interurbano. Si el retiro incumple ese plazo, el servidor puede acreditar un cupón del **10 %**, evitando duplicarlo. `MINUTOS_SLA` es un respaldo para cotizaciones sin estimación, no el plazo universal de todos los envíos.
- **Vencimiento de cupones:** cada cupón vence a los 90 días de emitido (`CUPONES_DIAS_VIGENCIA`). Al pagar no se acepta uno pasado de fecha, y un trabajo del servidor los marca como vencidos una vez por hora. Si el cupón está aplicado a un pago en curso cuando vence, se respeta. Siete días antes del vencimiento (`CUPONES_DIAS_AVISO`) el cliente recibe una notificación y un push, una sola vez por cupón.
- **Devoluciones a mano:** cuando la pasarela no puede devolver un pago (por ejemplo, un cobro real de MODO), el panel del admin lo muestra; el admin la hace desde el panel de la pasarela y la registra en el detalle del envío, con el número de operación. El pago queda devuelto y el cliente recibe un aviso.
- **Cobros de más:** si un envío se cobra dos veces (por ejemplo, un QR viejo que se paga tarde) o un pago llega con el envío ya cancelado, un trabajo del servidor lo devuelve solo y avisa al cliente. Si la pasarela no permite devolverlo (hoy solo Mercado Pago tiene devolución por API), queda en revisión y se avisa a los administradores para hacerlo a mano.

Estas tareas viven en el backend y usan `pg-boss` sobre PostgreSQL. No dependen de mantener abierta la aplicación. Sí dependen de que los trabajos estén habilitados y el proceso del servidor esté activo; se realizan barridos al arrancar y periódicamente.

## Arquitectura y organización

```mermaid
flowchart TD
    App["Aplicación Expo: web, Android e iOS"] --> API["API REST: Node.js y Express"]
    API --> DB["PostgreSQL y trabajos pg-boss"]
    API --> Integraciones["Storage, pagos, rutas y push"]
    App -. "Suscripciones autorizadas" .-> RT["Supabase Realtime"]
```

| Ubicación | Responsabilidad |
|---|---|
| `frontend/App.tsx` | Entrada visual, fuentes, restauración de sesión y acceso a la aplicación. |
| `frontend/src/navigation/` | Navegación y selección de pantallas según sesión y permisos. |
| `frontend/src/screens/` | Pantallas públicas, de clientes, choferes y equipo operativo. |
| `frontend/src/components/` | Formularios, botones, modales, mapas, navegación compartida y componentes de Boxy y administración. |
| `frontend/src/services/` | Cliente HTTP, sesión, llamadas a la API, Realtime, push y almacenamiento local. |
| `frontend/src/services/botLogistica/` | Interpretación de carga y direcciones, conversación y cotización de Boxy. |
| `frontend/src/hooks/`, `theme/`, `styles/` | Preferencias, tema, movimiento reducido y estilos. |
| `frontend/assets/` | Fuentes, iconos, ilustraciones e imágenes. |
| `backend/src/index.js`, `app.js` | Arranque del servidor, montaje de rutas y manejo HTTP. |
| `backend/src/rutas/` | Recursos de la API. |
| `backend/src/middleware/`, `esquemas/` | Autenticación, permisos, límites, seguridad y validación de solicitudes. |
| `backend/src/servicios/` | Lógica de negocio, sesiones, pagos, identidad, almacenamiento y operaciones de envíos. |
| `backend/src/trabajos/`, `outbox/` | Vencimientos, revisión de SLA y procesamiento de eventos. |
| `backend/src/db/`, `migrations/` | Conexión, inicialización y evolución versionada de la base. |
| `backend/src/observabilidad/` | Logs con Pino e integración opcional con Sentry. |
| `docs/` | Informe técnico, planes de pruebas, mantenimiento y evolución. |
| `.github/workflows/` | Integración continua y publicación de la Web App. |

Las rutas principales de la API se agrupan bajo `/api/auth`, `/api/perfil`, `/api/choferes`, `/api/vehiculos`, `/api/cotizaciones`, `/api/envios`, `/api/asignaciones`, `/api/pagos`, `/api/cupones`, `/api/admin`, `/api/soporte`, `/api/recorridos` y `/api/notificaciones`. El detalle está en el [README del backend](backend/README.md).

La persistencia incluye usuarios, sesiones, choferes, vehículos, cotizaciones, envíos, asignaciones, eventos, pagos, cupones, calificaciones de los choferes, soporte y notificaciones. Las migraciones son la referencia para la estructura de la base.

### Tecnologías principales

| Área | Tecnologías |
|---|---|
| Aplicación | Expo SDK 58, React Native 0.88, React 19.3 y TypeScript 6.0 |
| Navegación y web | React Navigation 7 y `react-native-web` |
| UI y recursos | Componentes propios, fuentes Poppins y DM Sans; Material Icons |
| Mapas y ubicación | `react-native-maps`, Google Maps JavaScript, Directions y `expo-location` |
| Identidad | `expo-camera`, ML Kit en móvil y comparación facial en backend |
| Persistencia local | `expo-secure-store` para la sesión en el teléfono; AsyncStorage para las preferencias y la sesión en la web |
| API y datos | Express 4, `pg`, PostgreSQL, `node-pg-migrate` y `pg-boss` |
| Sesiones y validación | JWT, `bcryptjs`, Zod, Helmet y `express-rate-limit` |
| Integraciones | Supabase, Mercado Pago, MODO y Expo Push |
| Observabilidad | Pino y Sentry opcional |
| Pruebas | Jest en frontend: `ts-jest` para la lógica y `jest-expo` con Testing Library para las pantallas; `node:test` y Supertest en backend |

### Diferencias entre web y móvil

El mapa tiene implementaciones separadas: `MapaSeguimiento.tsx` para móvil y `MapaSeguimiento.web.tsx` para web. La ruta por calles del móvil se solicita a `GET /api/recorridos`; la clave de Directions del servidor no se entrega a la aplicación.

Los módulos nativos de detección facial y prueba de vida requieren un build de desarrollo compatible. En la web la postulación se puede hacer, pero el escaneo del DNI con la cámara de la computadora es menos confiable (la propia pantalla lo advierte) y no hay prueba de vida, que tampoco funciona en Expo Go. Las notificaciones push nativas también necesitan dispositivo, permisos y credenciales de plataforma; el código omite su registro en web.

## Puesta en marcha

### Requisitos

- **Node.js 22.13.0 o superior**: lo pide Expo SDK 58 (el backend declara 22.12.0); los workflows usan Node 22.
- npm y Git.
- PostgreSQL propio o un entorno de desarrollo/staging de Supabase para ejecutar el backend.
- Herramientas nativas de Android o iOS si se va a generar un build local móvil.

Cloná el repositorio y entrá en su carpeta:

```bash
git clone https://github.com/ccchimi/Logitrak.git
cd Logitrak
```

### Trabajar solamente en frontend

No hace falta levantar ni modificar el backend si ya existe una API del equipo disponible para desarrollo.

```bash
cd frontend
npm ci
cp .env.example .env
```

Revisá `frontend/.env` y configurá `EXPO_PUBLIC_API_URL` con la API que corresponda. El ejemplo apunta a Render; las operaciones realizadas contra esa dirección usan los datos de ese entorno. Para pruebas que creen o modifiquen registros, usá una API y datos destinados a pruebas.

```bash
npm run web
```

Para iniciar Metro y elegir plataforma:

```bash
npm start
```

Los comandos `npm run android` y `npm run ios` generan y ejecutan builds nativos locales y requieren las herramientas de cada plataforma. Los perfiles de EAS están en [`frontend/eas.json`](frontend/eas.json).

### Ejecutar también el backend local

En otra terminal, desde la raíz del repositorio:

```bash
cd backend
npm ci
cp .env.example .env
```

Configurá `DATABASE_URL` con una base de desarrollo y definí un `JWT_SECRET` propio antes de arrancar:

```bash
npm run dev
```

**El arranque del backend aplica migraciones pendientes y siembra datos base.** No es una comprobación de solo lectura y no debe apuntarse a una base real para una prueba exploratoria. La API local usa por defecto el puerto `4000`.

Si el frontend corre en el navegador de la misma computadora, puede usar `http://localhost:4000`. Desde un teléfono físico, usá la IP LAN de la computadora con el puerto `4000`, o una API pública de pruebas. Reiniciá Expo cuando cambies las variables del bundle.

## Configuración

Los ejemplos completos están en [`backend/.env.example`](backend/.env.example) y [`frontend/.env.example`](frontend/.env.example). Los archivos con valores reales no se suben al repositorio.

### Backend

| Variable o grupo | Uso |
|---|---|
| `DATABASE_URL`, `JWT_SECRET` | Obligatorios para iniciar: conexión a PostgreSQL y firma de sesiones. |
| `DOBLE_FACTOR_CLAVE` | Opcional: clave para cifrar los secretos de la verificación en dos pasos. Si falta, se deriva de `JWT_SECRET`; cambiarla obliga a restablecer el 2FA del equipo. |
| `ADMIN_INICIAL_USUARIO`, `ADMIN_INICIAL_CONTRASENA` | Crean el primer administrador si la base no tiene ninguno. La contraseña necesita al menos 12 caracteres y no puede contener el usuario. Una vez creado, conviene vaciarlas. |
| `PORT`, `PUBLIC_API_URL` | Puerto local y URL pública usada para callbacks. Render asigna `PORT`. |
| `ENTORNO` | `desarrollo`, `staging` o `produccion`. Por defecto se selecciona producción en Render o con `NODE_ENV=production`, y desarrollo en los demás casos. |
| `ACCESS_TOKEN_EXPIRA`, `REFRESH_TOKEN_DIAS`, `JWT_EXPIRA` | Acceso corto (por defecto 15 min), refresh renovable (30 días por token) y token de compatibilidad (8 h). |
| `PGSSL`, `PGSSL_STRICT` | Configuración SSL de la conexión a PostgreSQL. |
| `DB_LIMITE_CONSULTA_MS`, `DB_LIMITE_TRANSACCION_INACTIVA_MS`, `DB_LIMITE_CONEXION_MS` | Límites de tiempo de la base: 15 s por consulta, 30 s para una transacción inactiva y 10 s para conectar, si no se configuran. Detalle en `backend/README.md`. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET` | Storage privado para documentos y comprobantes. |
| `SUPABASE_ANON_KEY`, `SUPABASE_JWT_SECRET` | Junto con Supabase, habilitan las suscripciones Realtime autorizadas de la aplicación. |
| `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` | Mercado Pago y validación de sus webhooks. Sin el secreto, los avisos del webhook se rechazan. |
| `MODO_API_URL`, `MODO_CLIENT_ID`, `MODO_CLIENT_SECRET`, `MODO_STORE_ID` | Integración con MODO; ver opciones adicionales en el ejemplo. |
| `RENAPER_API_URL`, `RENAPER_API_KEY` | Reservadas para RENAPER real, todavía pendiente de implementación. Configurar ambas selecciona un camino que lanza un error; la verificación vigente usa PDF417 y comprobaciones locales. |
| `MINUTOS_PARA_PAGAR`, `MINUTOS_ESPERA_CHOFER`, `MINUTOS_SLA` | Vencimiento de pago, espera por chofer y plazo de respaldo para SLA. |
| `CUPONES_DIAS_VIGENCIA` | Días que dura un cupón desde que se emite (90 si no se configura). |
| `CUPONES_DIAS_AVISO` | Días antes del vencimiento en que se avisa al cliente (7 si no se configura; 0 apaga el aviso). |
| `TRABAJOS_DESHABILITADOS` | `true` desactiva los trabajos de `pg-boss`. |
| `GOOGLE_DIRECTIONS_KEY` | Clave de servidor de Google Directions: distancia por calle de la cotización y recorrido del mapa en el teléfono. Sin ella, la cotización usa la distancia estimada entre localidades. |
| `EXPO_ACCESS_TOKEN` | Opcional, según la seguridad configurada para Expo Push. |
| `LOG_LEVEL`, `SENTRY_DSN` | Nivel de logs y reporte opcional de errores. |
| `PAGOS_CHOFERES_PROVEEDOR`, `PAGO_CHOFER_ESPERA_HORAS` | Pago a los choferes: proveedor de transferencias (por defecto `manual`, que no transfiere y deja las liquidaciones en el panel; `simulado` solo fuera de producción) y horas desde la entrega hasta pagar (por defecto 72). |
| `RETENCION_FOTOS_ENTREGA_DIAS`, `RETENCION_FOTOS_CHAT_DIAS`, `RETENCION_AUDITORIA_DIAS`, `RETENCION_ARREPENTIMIENTOS_DIAS` | Plazos de conservación (por defecto 180, 90, 365 y 1095 días): el trabajo diario `aplicar-retencion` borra las fotos de entrega y del chat vencidas, anonimiza la IP de los ingresos y quita los datos personales de los pedidos de arrepentimiento ya atendidos. Ver la [política de datos](docs/politica-de-datos.md). |
| `CORS_ORIGENES`, `CORS_RED_LOCAL`, `TRUST_PROXY` | Orígenes web permitidos y configuración de proxy. |

Se cargan primero `.env.<entorno>` y después `.env`, sin reemplazar variables ya definidas. Los valores del entorno del proceso tienen prioridad. En Render, se administran desde la configuración del servicio.

El porcentaje de compensación actual proviene de `BONIFICACION_SLA_PCT` en el cotizador. No se configura mediante una variable de entorno `DESCUENTO_SLA_PCT`.

### Frontend y builds

| Variable | Uso |
|---|---|
| `EXPO_PUBLIC_API_URL` | URL base de la API. |
| `EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY` | Mapa nativo de Android. |
| `EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY` | Google Maps en web. |
| `EXPO_PUBLIC_SENTRY_DSN` | Reporte opcional de errores del cliente. |
| `EXPO_BASE_URL` | Prefijo de exportación web; el workflow de Pages usa `/Logitrak`. |
| `GOOGLE_SERVICES_JSON` | Archivo de configuración de Firebase para builds Android, si se utiliza. |
| `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` | Integración de Sentry en el build cuando está configurada. No son variables públicas de la app. |

Las variables `EXPO_PUBLIC_*` quedan incorporadas en el cliente: nunca deben contener secretos de servidor. Las claves de Maps deben restringirse a las APIs, dominios o aplicaciones correspondientes. Las credenciales de Firebase, APNs y EAS se administran por los mecanismos de cada plataforma; no deben publicarse claves privadas.

La publicación web toma variables y secretos de GitHub Actions. Los builds de EAS requieren su propia configuración de entorno; no se debe asumir que heredan las variables configuradas en Render.

## Pagos: qué es real y qué es simulado

| Método | Implementación actual |
|---|---|
| Mercado Pago | Integración con checkout, consulta de estado y webhook firmado. Usa sandbox local si no hay token; el tipo de credenciales del proveedor determina si hay cobros reales. |
| MODO | Integración configurable en servicios y API; no aparece como método independiente en la pantalla de pago. Sin configuración se utiliza un circuito simulado. |
| Tarjeta ingresada directamente en Logitrak | **Procesador simulado:** valida datos y genera un resultado de prueba. No es una integración bancaria ni un cobro real de tarjeta. |

Los endpoints de inicio de pago admiten `Idempotency-Key`; el frontend conserva la clave de una operación cuando debe reintentar por falta de conexión. Esto reduce duplicados por reintentos, pero no reemplaza la conciliación de pagos aprobados por vías distintas.

No se deben ingresar datos reales de tarjetas en el procesador simulado. Para cobrar tarjetas de verdad hay que integrar un proveedor que tokenice los datos del lado del cliente (pendiente #22). El checkout, el webhook firmado y los reembolsos de Mercado Pago están cubiertos por pruebas de integración contra una pasarela simulada; con credenciales productivas falta probarlos de punta a punta (ver [integraciones](docs/integraciones.md)).

## Sesiones, Mi Perfil y preferencias

La aplicación utiliza JWT de acceso y refresh tokens rotativos y revocables. El backend guarda hashes de refresh tokens y contempla detección de reutilización. En el teléfono, el token de acceso y el refresh token se guardan en el almacenamiento seguro del sistema (`expo-secure-store`: Keychain en iOS, Keystore en Android); las sesiones guardadas por versiones anteriores se migran solas. En la web quedan en el almacenamiento del navegador, protegidas por la rotación y la detección de reuso.

En Mi Perfil:

- El cambio de contraseña comprueba la contraseña actual en el backend.
- El frontend puede comprobar credenciales usando login con el encabezado de verificación, sin abrir una sesión nueva. Esa comprobación no emite una autorización reutilizable para editar otros campos.
- El nombre, el email y el teléfono se cambian desde Mi Perfil y el servidor vuelve a pedir la contraseña en cada cambio. El email no se repite entre cuentas. El nombre de usuario no se cambia. El nombre de un chofer es el verificado con su DNI, y ese nombre, el domicilio y el vehículo los cambia el equipo. Un email nuevo todavía no se confirma con un código.
- "Descargar mis datos" entrega, con la contraseña, un .zip con todo lo que Logitrak guarda de la cuenta (derecho de acceso de la Ley 25.326): datos personales, cotizaciones, envíos, pagos, cupones, soporte, notificaciones, sesiones e ingresos; a los choferes les suma verificación, documentación, viajes y calificaciones. Adentro van `datos.json` y las fotos y adjuntos (verificación, entregas, chat y soporte). No incluye contraseñas ni tokens.
- Admin y soporte pueden activar la verificación en dos pasos: escanean un QR con una app autenticadora, confirman el primer código y reciben 10 códigos de respaldo de un solo uso. Desde ahí, el login pide el código después de la contraseña. Desactivarla o generar códigos nuevos pide contraseña y código, y un admin puede restablecérsela a quien perdió el teléfono.
- La eliminación de cuenta solicita contraseña y está sujeta a restricciones por rol y operaciones activas. El backend anonimiza datos y conserva los comprobantes previstos por su implementación.
- El tema claro/oscuro y el modo silencioso se guardan en el dispositivo, no en el servidor. El modo silencioso ya se respeta en el código, pero hoy la app no reproduce sonidos propios, y no cambia el sonido de las notificaciones push, que decide el sistema operativo.

La recuperación de contraseña la resuelve soporte, porque todavía no hay un proveedor de correo para mandar un link. La persona deja su usuario y un email o teléfono en "¿Te olvidaste la contraseña?", y el pedido llega como consulta a soporte; la respuesta es la misma exista o no la cuenta. Soporte verifica por ese contacto que la cuenta es de quien la pide y genera desde Usuarios una contraseña temporal, que se muestra una sola vez, vence a las 24 horas y cierra las sesiones abiertas. Al entrar con ella, la app pide elegir una contraseña nueva antes de abrir la sesión. Las cuentas del equipo y las que tienen verificación en dos pasos no se recuperan por este camino.

## Pruebas y calidad

Desde `frontend/`:

```bash
npm run typecheck
npm test -- --runInBand
npm run test:coverage -- --ci
npm run test:cobertura:app
npm run build:web
npm run verify:backend
```

Jest corre dos grupos: **lógica** (servicios, helpers y el cotizador, `*.test.ts`) y **pantallas** (componentes renderizados con `jest-expo` y Testing Library, `*.test.tsx`: el botón, la tarjeta de cotización, la entrega con PIN y foto, el login con verificación en dos pasos y con contraseña temporal, el pedido de recuperación, el formulario de tarjeta, las direcciones que sugiere Boxy, la corrección de una respuesta en la charla y una auditoría de contraste y texto ampliable de Boxy y del pago). Hoy son 712 pruebas de lógica y 286 de pantallas. La cobertura se informa por separado: `test:coverage` exige el umbral sobre el cotizador (tarifas, cargas, direcciones y NLP, hoy 98,7 % de líneas) y `test:cobertura:app` mide toda la app (hoy 34 % de líneas), que la CI publica en el resumen de cada ejecución sin frenar. `verify:backend` solo consulta la salud de la API configurada.

Desde `backend/`, con dependencias instaladas:

```bash
npm test
npm run test:cobertura
```

El backend suma 497 pruebas (cobertura de alrededor del 94 % de líneas), entre ellas una del **circuito completo** de un envío (`src/integracion/circuito-completo.test.js`): cotización calculada en el servidor, pago, oferta solo al chofer con el vehículo adecuado, retiro, entrega con PIN y foto, avisos, calificación, comprobante e historial.

Las pruebas que necesitan PostgreSQL deben usar `TEST_DATABASE_URL` con una base descartable. Sin esa configuración, parte de las pruebas de integración se omite. No se debe reutilizar la base operativa para ejecutar pruebas.

La [CI](.github/workflows/ci.yml) ejecuta pruebas y cobertura de frontend y backend, verifica que el cotizador empaquetado esté actualizado y utiliza PostgreSQL descartable para integración. Se activa con push y pull requests a `main`, semanalmente y de forma manual. La publicación web está en un [workflow separado](.github/workflows/web.yml).

Los resultados y la cantidad de pruebas de cada ejecución están disponibles en el [historial de CI de GitHub Actions](https://github.com/ccchimi/Logitrak/actions/workflows/ci.yml).

## Despliegue y operación

- **Frontend web:** GitHub Actions instala dependencias, exporta Expo y publica `frontend/dist` en GitHub Pages cuando cambian los archivos definidos por el workflow en `main`.
- **Backend:** Render construye la API desde `ccchimi/Logitrak` con `npm install` y la arranca con `npm start` en cada push a `main`.
- **Base y archivos:** PostgreSQL y Storage privado en Supabase. Las migraciones se aplican durante el arranque del backend.
- **Móvil:** EAS Build utiliza los perfiles `development`, `preview` y `production`. El perfil `preview` es un perfil de compilación interna, no una vista previa local que evite la autenticación.
- **Salud:** `GET /api/salud/vivo` verifica que el proceso responde; `GET /api/salud` informa preparación y estado de la base y componentes. Ninguno reemplaza pruebas funcionales.
- **Observabilidad:** logs estructurados con Pino, identificador de solicitud y reporte opcional a Sentry. La configuración de Sentry y el envío de símbolos requieren credenciales del entorno correspondiente.

La API corre en el plan gratuito de Render: después de un rato sin tráfico el servicio se suspende, el primer acceso tarda alrededor de un minuto y los trabajos de fondo se reanudan recién cuando el proceso vuelve a arrancar (al hacerlo, barren lo que quedó vencido). Para operar en serio hace falta un plan sin suspensión.

## Limitaciones y trabajo pendiente

Además de las restricciones de Mi Perfil y pagos ya descritas:

- Guardar tarjetas desde la pantalla de métodos de pago está pendiente: el cliente elige el medio en cada envío. La cuenta de cobro del chofer (CBU/CVU) sí se guarda.
- El listado de envíos se pagina por cursor y el historial carga de a 20. El panel del equipo calcula en el servidor sus indicadores, la serie por día (en hora de Argentina) y las alertas, y "Todos los pedidos" filtra, ordena y pagina en el servidor.
- La compatibilidad y configuración de identidad, mapas y push deben validarse por plataforma. El despliegue iOS necesita sus credenciales específicas.
- Las notificaciones por correo no están implementadas como canal general; no hay proveedor de correo, el registro no pide email y el que se carga en Mi Perfil no se confirma. Por eso el comprobante del envío se descarga desde la app y no se manda por mail.
- La recuperación de contraseña depende de que soporte verifique bien la identidad por el contacto del pedido. Con un proveedor de correo podría pasar a un link de un solo uso. Las cuentas admin creadas antes del cambio de seguridad deben cambiar su contraseña desde Mi Perfil: al arrancar, el log avisa si alguna todavía es igual al usuario.
- Los términos y la política de privacidad tienen los datos del responsable sin completar y falta que los revise un asesor legal antes del lanzamiento ([legal.md](docs/legal.md)).
- La inteligencia logística predictiva descrita en el roadmap es una evolución propuesta, no una capacidad ya implementada de Boxy.

El detalle de cada punto abierto, con su prioridad y qué hace falta para cerrarlo, está en los [pendientes técnicos](docs/pendientes-logitrak.md); la evolución a mediano plazo, en el [roadmap](docs/ROADMAP.md).

## Documentación relacionada

- [Análisis y diseño (entregables del Seminario Final)](docs/seminario/README.md): requerimientos (también por plataforma, Web y APK), casos de uso, prototipos, diagramas de clases, entidad relación y componentes, casos de prueba, trazabilidad, interfaces, manual de instalación, plan post cursada, Gantt y [manual de usuario](docs/seminario/18-manual-de-usuario.md).
- [Términos, privacidad y botón de arrepentimiento](docs/legal.md) y [publicación en Google Play](docs/mobile/play-store.md).
- [Pruebas de carga](docs/qa/pruebas-de-carga.md) y [pendientes](docs/pendientes-logitrak.md).
- [Backend: configuración, endpoints y operación](backend/README.md).
- [Frontend: aplicación y estructura](frontend/README.md).
- [Mobile App: instalación, configuración y builds Android/iOS](docs/mobile/README.md).
- [Recursos gráficos y fuentes](frontend/assets/README.md).
- [Informe técnico del Parcial 2](docs/informe-tecnico-parcial-2.md).
- [Integraciones: qué es real, qué es simulado y qué falta configurar](docs/integraciones.md).
- [Política de tratamiento, conservación y eliminación de datos personales](docs/politica-de-datos.md).
- [Plan de pruebas](docs/qa/plan-de-pruebas-cotizador.md).
- [Pruebas unitarias](docs/qa/pruebas-unitarias.md).
- [Plan de mantenimiento](docs/qa/plan-de-mantenimiento.md).
- [Propuesta de inteligencia logística predictiva](docs/MODULO-IA-PREDICTIVA.md).

`node_modules/` contiene dependencias instaladas y `frontend/dist/` la exportación web generada. Ambas están excluidas por las reglas de Git; se regeneran a partir del código y los archivos de dependencias.

---

© 2026 Logitrak. Todos los derechos reservados.
