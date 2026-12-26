# Logitrak · Frontend Web

Documentación del frontend de Logitrak en su versión **Web App**: arquitectura, pantallas, configuración, ejecución local y publicación en navegador.

El código de `frontend/` se comparte con Android e iOS mediante Expo y React Native. La instalación y compilación nativa tienen una [guía exclusiva de Mobile App](../docs/mobile/README.md). La carpeta `docs/mobile/` contiene documentación; no es otro proyecto de código.

- [Web App en GitHub Pages](https://ccchimi.github.io/Logitrak/).
- [API configurada en Render](https://logitrak.onrender.com).
- [Documentación general](../README.md) y [backend](../backend/README.md).

Todo lo que necesita sesión o datos pasa por la API; los mapas y Sentry usan además las claves públicas de `.env`. Esta guía describe el navegador; los requisitos nativos están en la guía mobile.

## Tecnologías

| Área | Implementación actual |
|---|---|
| Base | Expo SDK 58, React Native 0.88, React 19.3 y TypeScript 6.0 |
| Navegación | React Navigation 7, stack nativo y contexto de flujo raíz |
| Web | `react-native-web` y exportación estática de Expo |
| UI | Componentes propios, `expo-linear-gradient`, fuentes Poppins y DM Sans, Material Icons |
| Mapas web | Google Maps JavaScript y componente `MapaSeguimiento.web.tsx` |
| Permisos y cámara web | Integración de los componentes compartidos según soporte del navegador |
| Sesión y preferencias | `expo-secure-store` para la sesión en el teléfono, AsyncStorage para preferencias (y la sesión en la web), cliente HTTP compartido y hooks de tema/preferencias |
| Tiempo real | Supabase Realtime para seguimiento y soporte, con credenciales emitidas por el backend |
| Errores | Integración opcional con Sentry |
| Pruebas | Jest: `ts-jest` para la lógica y `jest-expo` con Testing Library para las pantallas; comprobación de tipos con `tsc` |

El mapa web tiene su implementación en `MapaSeguimiento.web.tsx`. No se utiliza `react-native-maps-directions` ni una variable pública `EXPO_PUBLIC_GOOGLE_DIRECTIONS_KEY`. La ruta por calles, en la web y en el móvil, la pide a `GET /api/recorridos` (Routes API desde el servidor); la clave web solo necesita Maps JavaScript y Geocoding.

## Estructura

| Ubicación | Responsabilidad |
|---|---|
| `App.tsx` | Carga de fuentes, restauración de sesión, presentación pública y entrada a la aplicación. |
| `src/navigation/AppNavigator.tsx` | Stack, persistencia de navegación y selección del inicio según permisos. |
| `src/navigation/RootFlowContext.tsx` | Comunicación con el flujo raíz. |
| `src/screens/` | Pantallas. |
| `src/components/` | Controles reutilizables, modales, marco de aplicación, mapas y escáner. |
| `src/components/boxy/`, `inicio/`, `pago/`, `postulacion/` | Cotización de Boxy, portada pública, pantalla de pago y pasos de la postulación. |
| `src/components/chofer/`, `envio/`, `perfil/`, `admin/`, `auth/` | Piezas de las pantallas grandes (consola del chofer, detalle del envío, Mi Perfil, panel del equipo y cambio de la contraseña temporal), separadas para que cada pantalla quede en coordinación de estado y llamadas. |
| `src/services/api.ts` | URL base, HTTP, encabezados, sesiones, refresh y tratamiento de errores de conexión. |
| `src/services/*Service.ts` | Contratos y operaciones de cada dominio. |
| `src/services/botLogistica/` | Conversación, interpretación y cotización de Boxy. |
| `src/services/botSoporte/` | Asistente local de soporte y motivos para avisar un problema desde el viaje (`PROBLEMAS_VIAJE`). |
| `src/services/realtime*.ts` | Suscripciones para seguimiento y soporte. |
| `src/services/almacenamiento.ts`, `monitoreo/` | Persistencia local y reporte de errores. |
| `src/hooks/` | Tema, preferencias, movimiento reducido, animaciones de Boxy, panel del equipo y GPS del viaje (`useGpsDelViaje`, `useCompartirUbicacion`). |
| `src/helpers/`, `constants/` | Funciones puras con pruebas propias (formato, cupones, chat, perfil, panel, actividad del chofer, detalle del envío, postulación) y contenido estático. |
| `src/theme/`, `styles/` | Paletas, variables de diseño y estilos. |
| `assets/` | Fuentes, ilustraciones, iconos e imágenes; ver [recursos y licencias](assets/README.md). |
| `scripts/verificar-backend.mjs` | Comprobación de salud de la API configurada. |
| `app.config.js`, `app.json` | Configuración Expo y prefijo de exportación web. Los perfiles EAS se explican en la guía mobile. |

Las pantallas no llaman a la API con `fetch` directamente: usan los servicios, que pasan por `api.ts` (URL base, token, renovación de sesión y errores de conexión). Las excepciones son las que hablan con otros servicios: Google Maps en la web, Supabase Realtime y el registro de push en Expo.

## Boxy y las cotizaciones

Boxy es un motor basado en reglas que se ejecuta en el cliente; no es un modelo de lenguaje remoto. Sus piezas principales son:

| Archivo | Función |
|---|---|
| `nlp.ts`, `conversacion.ts` | Interpretación de respuestas y conducción de la conversación. Cada respuesta guardada se puede tocar para corregirla sin reiniciar: `SolicitudEnvioScreen` la valida de nuevo y sigue donde estaba o recotiza, y la cotización anterior queda marcada como reemplazada. |
| `direcciones.ts` | Validación y normalización de direcciones, cobertura y estimación de distancias. Si rechaza una dirección, indica qué dato revisar (`datosARevisar`) y propone hasta 3 parecidas de la cobertura (`sugerirDirecciones`), que `ComposerBoxy` muestra como botones. |
| `cargas.ts` | Clasificación de la carga y necesidades especiales. Antes de cotizar, `cargaNoPermitida` rechaza lo que Logitrak no transporta (personas, animales vivos, armas, drogas, dinero en efectivo), explica por qué y vuelve a pedir la descripción. |
| `tarifas.ts` | Selección de vehículo y desglose del precio, capacidades, tiempos y condiciones. |
| `conocimiento.ts`, `types.ts` | Datos y contratos compartidos por el motor. |

La inferencia inicial es local, pero **las direcciones y los datos de carga sí se envían al backend** al guardar la cotización y crear el pedido. El backend recalcula con una versión empaquetada del mismo motor y su importe es la referencia para cobrar. En la app la distancia se estima entre localidades (`estimarDistancia`); el servidor, si tiene la clave de Google Directions, usa la distancia por calle, y Boxy lo avisa ("Ajusté el precio con la distancia por calle: 300,4 km"). Las franjas horarias, fechas y demás condiciones operativas también influyen en el resultado.

La predicción logística del [roadmap](../docs/MODULO-IA-PREDICTIVA.md) es una evolución propuesta; hoy Boxy no aprende de los envíos anteriores.

## Pantallas y navegación

`Inicio` se presenta desde `App.tsx`; no es una ruta del stack autenticado. Una sesión restaurada puede entrar directamente a la aplicación. Las rutas registradas incluyen:

**El marco de las pantallas en el teléfono** (`components/AppShell.tsx`, menos de 900 px de ancho):

- La barra de abajo (Dashboard, Cuponera, Pago, Perfil o las de cada rol) flota sobre el contenido. `AppShell` mide su alto y deja ese espacio al final del contenido, así ninguna pantalla queda tapada; las pantallas no necesitan sumar un relleno propio.
- En las conversaciones (Boxy, el chat del envío y Soporte) la barra no aparece: tienen su propio campo para escribir abajo, que la barra tapaba.
- Una pestaña de la barra, el logo o "Volver al panel" vuelven a la pantalla si ya está abierta (`navigate(ruta, undefined, { pop: true })`). En React Navigation 7, `navigate` sin esa opción apila una copia nueva en cada toque, y las pantallas ocultas seguían consultando al servidor.
- La flecha del encabezado vuelve a la pantalla anterior (del chat al detalle del envío, por ejemplo) y, si se entró directo, al panel. Por eso las pantallas no muestran una flecha propia en el teléfono; en escritorio, donde el encabezado no la tiene, sí.
- En la web, `public/index.html` y `components/MejorasWeb.tsx` usan la altura visible real (`100dvh`; con `100%`, en el celular el pie quedaba debajo de la barra del navegador) y le piden a Chrome para Android que el teclado achique la página en lugar de taparla (`interactive-widget=resizes-content`). Los campos de texto usan al menos 16 px de letra en pantallas angostas, porque con menos el iPhone agranda la página al tocarlos.
- En el chat del envío y en Soporte, en la web, Enter envía y Shift+Enter baja de línea (`helpers/teclado.ts`).

| Ruta | Pantalla y alcance |
|---|---|
| `Login`, `Registro`, `Recuperar` | Inicio de sesión (con el paso del código si la cuenta tiene verificación en dos pasos, y el de elegir una contraseña nueva si entró con una temporal), alta de clientes y pedido de recuperación a soporte. El registro exige aceptar los términos y la política de privacidad. |
| `Legal`, `Arrepentimiento` | Términos y condiciones, política de privacidad y botón de arrepentimiento. También se abren sin sesión desde el pie de la portada y con `?pagina=terminos`, `?pagina=privacidad` o `?pagina=arrepentimiento` ([legal.md](../docs/legal.md)). |
| `Home` | Inicio de cliente (envíos paginados, con el estado del pago separado de la búsqueda de chofer y los pedidos pendientes para retomar) o panel operativo para cuentas con permiso de consultar todos los envíos: indicadores primero y una bandeja de pendientes con devoluciones, pagos a choferes y pedidos de arrepentimiento. |
| `SolicitudEnvio` | Conversación con Boxy y confirmación de cotización. Comparte con Soporte y el chat del envío el componente `Conversacion`: conserva la posición de lectura, permite volver al final y no pierde el borrador si falla el envío. |
| `Pago` | Checkout con resumen (`ResumenPago`), cuponera integrada (el descuento se revalida antes de pagar), Mercado Pago y formulario de tarjeta simulada (`FormularioTarjeta`). |
| `Seguimiento`, `DetalleEnvio` | El próximo paso del envío destacado (`ProximoPaso`), mapa con controles para web y móvil, estado, eventos, datos del chofer con su promedio de calificaciones, comprobante de entrega, la calificación del envío, la descarga del comprobante en PDF y el acceso al chat con los mensajes sin leer. |
| `ChatEnvio` | Chat del envío entre el cliente y el chofer, con texto y fotos (se tocan para ampliarlas): mensajes por día, "Enviado"/"Leído" en el último propio y el motivo cuando está cerrado. Se abre desde el detalle, la tarjeta del viaje del chofer o el aviso. |
| `Historial` | Envíos entregados, de a 20, con "Cargar más" (o al llegar al final) y búsqueda por código o dirección. El resumen (cantidad, total pagado y cumplimiento del SLA) viene del servidor, y cada envío dice si el retiro se demoró. |
| `Perfil` | Plan actual del cliente (`PlanUsuario`, con el comparador de planes), datos, cambio de contraseña, verificación en dos pasos (equipo), preferencias, descarga de los datos de la cuenta, cierre de sesión y eliminación de cuenta según restricciones. |
| `Cuponera` | Cupones acreditados con su vencimiento ("Vence en 3 días", "Venció el…"), resaltado en la última semana, y cómo usarlos. El aviso de cupón por vencer abre esta pantalla. |
| `TrabajaConNosotros` | Formulario de postulación por pasos, vehículo, DNI y selfie, con una guía de identidad (`GuiaIdentidad`) y el pedido de permiso de cámara (`PermisoCamara`). En la Web App ofrece "Seguir con el teléfono": `TraspasoTelefono` muestra un QR y recibe el escaneo hecho en el teléfono. Si la cámara no lee el código, `EscanerIdentidad` permite subir una foto del dorso (lee el PDF417 de la imagen con `scanFromURLAsync`) y otra del frente; la selfie sigue siendo con la cámara. |
| `EscaneoEnTelefono` | Lo que abre el teléfono desde ese QR (`?escanear=<código>`, sin iniciar sesión): el mismo escáner de identidad, y el resultado vuelve a la computadora. `App.tsx` la muestra en lugar de la app cuando la dirección trae el código. |
| `Chofer` | Ofertas que su vehículo puede llevar (un viaje a la vez), asignación, avances, chat con el cliente, "Avisar un problema" (abre Soporte con el envío precargado), cierre de viaje y la tarjeta "Tu calificación" con su promedio y los últimos comentarios. |
| `Estadisticas` | Rendimiento de los últimos 7, 30 o 365 días. El gráfico agrupa entregas por día, bloques de cinco días o mes calendario. La valoración es histórica. |
| `TodosPedidos` | Todos los pedidos con filtros (estado, cliente, chofer, fechas, "requiere atención"), búsqueda, orden y páginas numeradas, resueltos en el servidor. |
| `UsuariosAdmin` | Usuarios con filtros, paginación, edición de datos y cambio de roles según permisos. |
| `Soporte` | Asistente, tickets, conversación y atención del equipo. Si llega con `envioCodigo` desde el viaje del chofer, muestra los motivos del viaje y crea la consulta vinculada y derivada a una persona. |
| `Notificaciones` | Bandeja y lectura de avisos. |
| `MetodosPago` | Actividad de pagos del cliente por envío (`ActividadPagos`): consulta los pagos y retoma uno pendiente, comprobando el importe y el estado del envío antes de abrir el checkout y sin duplicar la operación. Las tarjetas guardadas siguen pendientes (#22). |
| `MetodoCobro` | Cobros del chofer (`CuentaCobroScreen`): la cuenta de destino (`CuentaDestino`, con el CBU/CVU y el CUIT/CUIL ocultos salvo al modificarla, validados con sus dígitos verificadores) y los movimientos (`Movimientos`) con saldos por cobrar y cobrado y filtros por estado. |

Las ofertas, su toma y el aviso a los choferes usan las mismas reglas con las que el cotizador eligió el vehículo: peso facturable (el mayor entre el real y el volumétrico), bultos, volumen y capacidad especial (cadena de frío, carga voluminosa o mercancía peligrosa). El backend las aplica (`servicios/envios/compatibilidad.js`). Un chofer con un envío asignado o en viaje no recibe ofertas ni puede tomar otro; la consola ya ocultaba las ofertas durante el viaje.

El chofer inicia en su consola. Qué pantallas y botones ve cada cuenta lo decide `permisos.ts` con la lista de capacidades que devuelve el login; el backend vuelve a comprobar el permiso y el acceso al recurso en cada pedido, así que esconder un botón es solo una cuestión de interfaz.

### Panel del equipo

`AdminDashboardScreen`, `TodosPedidosScreen`, `UsuariosAdminScreen`, `usePanelAdmin` y los servicios de administración consumen datos de la API, sin descargar todos los pedidos. `usePanelAdmin` pide `/api/envios/panel` (indicadores, serie por día en hora de Argentina, distribución, alertas y opciones de filtro) y los cinco pedidos más recientes. `TodosPedidosScreen` arma la consulta con `parametrosDeConsulta` y pide a `/api/envios/consulta` solo la página que muestra; la búsqueda se manda cuando se deja de escribir. El listado de usuarios también recibe búsqueda, rol, fechas, orden y paginación desde el servidor.

`DevolucionesPendientes` muestra en el panel del admin los pagos que la pasarela no pudo devolver; cada fila lleva al detalle del envío, donde "Registrar devolución hecha a mano" pide confirmar y, opcionalmente, el número de operación.

Con el permiso `usuarios.editar` (solo admin), cada fila de Usuarios abre `components/admin/EditarUsuarioModal.tsx`: el nombre de cualquier cuenta y, en los choferes, el email, el teléfono, el domicilio y el vehículo. El código de chofer y el DNI se muestran pero no se editan, y desde el mismo modal se pasa al cambio de rol. `helpers/perfilesAdmin.ts` arma solo los campos que cambiaron y los valida igual que el servidor. Soporte ve la lista pero no edita. Con el permiso `usuarios.restablecer_contrasena` (soporte y admin), los clientes y choferes tienen el botón "Contraseña temporal" (`components/admin/ContrasenaTemporalModal.tsx`): pide confirmar que se verificó la identidad por el contacto del pedido y muestra la contraseña una sola vez, con su vencimiento. En una cuenta del equipo, el modal muestra si tiene la verificación en dos pasos y el admin puede restablecerla (dos toques para confirmar), salvo la propia. El permiso llega con el inicio de sesión: un admin con la sesión abierta desde antes de esta versión tiene que volver a entrar para ver la opción.

### Seguimiento, entrega y avisos

- El navegador utiliza `MapaSeguimiento.web.tsx`, con Google Maps JavaScript y una clave restringida por origen web. El mapa calcula una ruta y muestra al chofer en su última posición GPS, con una flecha de dirección; si pasan más de 2 minutos sin novedades, el marcador se atenúa. Sin envío real (la vista de demostración), el marcador recorre la ruta animado.
- El seguimiento escucha cambios de estados y eventos con Realtime cuando está disponible. Mantiene consultas de respaldo cada 60 segundos con la conexión activa y cada 10 segundos sin ella. La posición del chofer llega en el aviso de Realtime de `ubicaciones_chofer`, sin volver a pedir el envío. Si se abre el seguimiento solo con el código del envío (desde el panel), las direcciones salen del propio envío.
- En la consola del chofer, `useCompartirUbicacion` comparte la posición mientras hay un viaje en curso y la app está abierta: cuando se movió 15 m, como mucho cada 8 s, y al menos cada 45 s. Muestra si la está compartiendo o por qué no (sin permiso, GPS apagado), con un botón para reintentar. En la web usa `navigator.geolocation` directamente (`services/gps.ts`): el seguimiento web de `expo-location` no entrega las posiciones cuando el id del navegador no coincide con el suyo.
- El chofer confirma la entrega con el PIN informado por el receptor y una foto, mediante el servicio de asignaciones. El PIN y su bloqueo los controla el backend.
- Con el envío entregado, el detalle le muestra al cliente la tarjeta "¿Cómo fue la entrega?" (`components/envio/TarjetaValoracion.tsx`): elige de 1 a 5 estrellas, cada una con su nombre (Mala a Excelente) y accesible como grupo de opciones, y puede dejar un comentario de hasta 500 caracteres. Se califica una sola vez; después queda a la vista como "Tu calificación". El chofer ve su promedio y la distribución en `components/chofer/TarjetaReputacion.tsx`, que se recarga al cerrar cada entrega. Los textos y el formato del promedio están en `helpers/valoraciones.ts`.
- El chofer puede activar "Seguir compartiendo con la app minimizada": `services/gpsSegundoPlano.ts` registra una tarea de `expo-task-manager` (se define al cargar `index.ts`) y usa `startLocationUpdatesAsync` con el servicio en primer plano de Android y su notificación fija. Pide el permiso de ubicación "todo el tiempo", aplica las mismas reglas de envío que en primer plano y se apaga al terminar el viaje. No existe en la web ni en Expo Go.
- `ChatEnvioScreen` escucha `envio_mensajes` por Realtime (mensajes nuevos y leídos) y, sin Realtime, consulta cada 5 segundos. Los helpers de `helpers/chat.ts` arman los separadores por día, el estado de lectura y la validación del texto (hasta 1000 caracteres) y de la foto (hasta 8 MB). El botón 📷 usa `expo-image-picker`: en el teléfono ofrece sacar una foto o elegirla de la galería, y en la web abre el selector de archivos; antes de mandarla se ve una vista previa que se puede quitar.
- Desde que el envío está pago, la tarjeta de pagos del detalle tiene "Descargar comprobante (PDF)" (para el cliente y el personal). `obtenerComprobante` lo recibe en base64 y `guardarPdf` (`services/descargas.ts`) lo descarga en la web, lo guarda en la carpeta que se elija en Android o abre la hoja de compartir en iOS.
- Soporte combina Realtime con consultas periódicas. La bandeja de notificaciones y el push son mecanismos distintos.
- La Web App dispone de la bandeja de notificaciones, pero `pushService.ts` omite el registro push en web. La configuración de notificaciones nativas está en la guía mobile.

## Estadísticas del chofer

La pantalla usa días locales e incluye hoy hasta la última actualización. En el año móvil, el primer y el último mes pueden ser parciales. El gráfico muestra el intervalo exacto al seleccionar una barra.

- Los viajes realizados son las entregas completadas por fecha de cierre (`respondidaEn`). Las ganancias suman sus importes `pagoChofer` en ARS. Los importes faltantes se indican aparte.
- Las asignaciones se agrupan por fecha de creación (`generadaEn`) y estado actual. El cumplimiento es el porcentaje de esas asignaciones que se completaron. Un viaje creado antes del período y finalizado dentro de él suma a las ganancias y entregas, pero queda fuera de este porcentaje.
- `GET /api/asignaciones` devuelve hasta 100 registros ordenados por creación descendente. Al recibir 100 se advierte sobre cobertura parcial en cualquier período. Una asignación antigua pudo cerrarse recientemente. La valoración de `GET /api/asignaciones/reputacion` abarca todo el historial.

### Agregación pendiente en el servidor

Propuesta para el equipo de backend, sin cambios en las consultas actuales del cliente. Incorporar una operación de resumen autenticada para el chofer de la sesión. Recibir inicio inclusivo, fin exclusivo, zona horaria y agrupación por día, bloques de cinco días desde el inicio o mes calendario. Devolver rango efectivo, hora de corte y cobertura.

1. Agregar todas las asignaciones antes de cualquier límite. Filtrar por creación para devolver el total y los conteos por estado. Sin asignaciones, devolver cumplimiento nulo.
2. Consultar por separado las completadas por fecha de cierre, sin restringir su creación. Devolver cantidad de viajes, suma de pagos e importes faltantes por intervalo y en total. Distinguir intervalos sin cobertura de intervalos con cero entregas.
3. Para contar todas las ofertas recibidas, registrar cada oferta presentada al chofer con identificador único, fecha de presentación, estado y fecha de resolución. Tomar un envío crea una asignación aceptada y no permite reconstruir todas las ofertas anteriores.
4. Para filtrar la valoración, devolver cantidad y promedio de calificaciones creadas en el rango, con promedio nulo si no hay calificaciones.

## Mi Perfil, sesión y preferencias

La aplicación guarda la sesión y utiliza refresh tokens para renovar el acceso. En Android e iOS el token de acceso y el refresh token van al almacenamiento seguro del sistema (`leerSecreto`/`guardarSecreto` en `services/almacenamiento.ts`, con `expo-secure-store`); una sesión guardada por una versión anterior pasa sola al llavero y se borra la copia sin cifrar. Si el llavero falla, el secreto no se guarda en claro: la sesión sigue en memoria y al reabrir la app pide ingresar. En la web siguen en el almacenamiento del navegador. El cierre de sesión borra el estado local e intenta revocar la sesión remota; la baja de push corresponde al flujo móvil. Si no hay conexión, la revocación remota no queda garantizada por el borrado local.

| Función | Estado del código actual |
|---|---|
| Consulta de perfil y resumen | Conectada a los servicios de perfil. |
| Cambio de contraseña | Disponible; exige la contraseña actual al guardar en el backend. |
| Comprobación previa de contraseña | Usa login con `X-Logitrak-Sesion: verificar`; comprueba que la identidad devuelta coincide con la cuenta local y no reemplaza la sesión. |
| Nombre, email y teléfono | `EditarPerfilModal` verifica la contraseña, muestra el valor actual y valida con las mismas reglas que el servidor (`helpers/perfil.ts`); `actualizarDatosPerfil` guarda con la contraseña en `/api/perfil/datos` y renueva la sesión. Vaciar el email o el teléfono los borra, salvo para un chofer. |
| Usuario, domicilio y vehículo | No se editan desde acá: el usuario es fijo y los datos de la ficha del chofer los cambia el equipo. |
| Verificación en dos pasos | Solo admin y soporte. `DobleFactorModal` guía la activación: contraseña, QR (o la clave en grupos de 4 para cargarla a mano), primer código y los 10 códigos de respaldo, que se pueden descargar en un `.txt`. Con la verificación activa, la tarjeta muestra cuántos códigos quedan (avisa con 3 o menos) y permite generar nuevos o desactivarla con contraseña y código (`services/dobleFactorService.ts`, `helpers/dobleFactor.ts`). En el login, `iniciarSesion` devuelve el desafío y `completarSegundoFactor` termina el ingreso; el campo acepta el código pegado con espacios y los de respaldo con o sin guion. |
| Descargar mis datos | `ExportarDatosModal` pide la contraseña y guarda un .zip con `datos.json` (todo lo de la cuenta) y la carpeta `archivos/` con las fotos y los adjuntos; si alguno no se pudo incluir, lo avisa. Si el servidor es viejo y solo devuelve el JSON, guarda el .json: en la web se descarga, en Android se elige la carpeta y en iOS se abre la hoja de compartir (`services/descargas.ts`). |
| Eliminación de cuenta | Conectada al endpoint correspondiente, con contraseña y restricciones por rol y operaciones activas. |
| Tema claro/oscuro y modo silencioso | Guardados en el dispositivo por `preferenciasService.ts` (AsyncStorage); no viajan al servidor, así que cada dispositivo tiene los suyos. |

La comprobación previa solo sirve para no abrir el editor con una contraseña equivocada: no deja ninguna autorización guardada, y `/api/perfil/datos` vuelve a pedir la contraseña al guardar.

El modo silencioso se guarda y `reproducirSonido` lo respeta, pero hoy ninguna pantalla reproduce sonidos propios, así que el interruptor no tiene efecto visible; tampoco cambia el sonido de las notificaciones push, que decide el sistema operativo. Las animaciones respetan la preferencia de movimiento reducido del sistema (`useMovimientoReducido`).

La recuperación de contraseña la resuelve soporte. `RecuperarScreen` manda el usuario y un email o teléfono de contacto (`pedirRecuperacion`) y muestra siempre el mismo mensaje, exista o no la cuenta; no pide una contraseña nueva. Cuando alguien entra con la contraseña temporal que generó soporte, el login no abre la sesión: muestra `components/auth/CambioContrasenaTemporal.tsx` para elegir una nueva (`completarCambioDeContrasena`) y recién ahí entra. Una vez validada, la contraseña se borra del campo y de la memoria del login.

## Pagos e identidad: alcance actual

La interfaz ofrece Mercado Pago (link y QR) y tarjeta. La integración directa con MODO está en el backend, pero no aparece como método en la pantalla de pago (pendiente #21). El QR que se muestra es el link de Checkout Pro de Mercado Pago.

El formulario de tarjeta utiliza un **procesador simulado en el backend**. No deben ingresarse tarjetas reales. Cada campo se valida mientras se escribe con las mismas reglas que el servidor (`helpers/tarjeta.ts`: marca, largo, Luhn, vencimiento y largo del código de seguridad según la marca): el aviso aparece debajo del campo sin repetir los dígitos y, al tocar Pagar, el aviso general dice qué campos revisar. El servidor vuelve a validar todo. Guardar tarjetas o cuentas de cobro desde `MetodosScreen` también está pendiente.

La postulación de chofer combina datos personales, vehículo, lectura del DNI y selfie. En navegador, la cámara y la lectura del documento dependen de sus permisos y compatibilidad. La prueba de vida de ML Kit requiere el flujo nativo documentado en Mobile App. La comparación facial depende de los modelos del servidor y RENAPER real sigue pendiente en backend.

## Requisitos y configuración

Usá **Node.js 22.13.0 o superior**, el mínimo de Expo SDK 58. Los workflows usan Node 22. Hace falta una API alcanzable; no es obligatorio ejecutar el backend local para trabajar en frontend.

Desde la raíz del repositorio:

```bash
cd frontend
npm ci
cp .env.example .env
```

Configurá las variables de `.env` antes de iniciar Expo:

| Variable | Uso |
|---|---|
| `EXPO_PUBLIC_API_URL` | URL de la API. El ejemplo apunta al servicio en Render. |
| `EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY` | Maps JavaScript y rutas en web. |
| `EXPO_PUBLIC_SENTRY_DSN` | Reporte opcional de errores. |

Para navegador y backend en la misma computadora puede usarse `http://localhost:4000`. Si la API corre en otra máquina o está desplegada, configurá su URL alcanzable. Un sitio servido por HTTPS debe consumir una API HTTPS para evitar bloqueos de contenido mixto. Conviene definir la URL explícitamente.

Las variables `EXPO_PUBLIC_*` forman parte del bundle y no son secretas. Restringí la clave web de Maps por origen y APIs utilizadas, incluyendo el dominio publicado y los orígenes locales necesarios. La clave `GOOGLE_DIRECTIONS_KEY` pertenece únicamente al backend. Reiniciá Expo después de cambiar variables del cliente.

El ejemplo de API pública utiliza datos del entorno al que apunta. Para pruebas que creen o modifiquen registros, usá un entorno y cuentas destinados a pruebas.

## Ejecución, comprobaciones y builds

Ejecutá los comandos desde `frontend/`:

| Comando | Qué hace |
|---|---|
| `npm start` | Inicia Metro; permite elegir la plataforma web. |
| `npm run start:go` | Inicia Metro en modo Expo Go: el QR se abre con la app Expo Go (sirve en iPhone, donde no hay development build). También se puede entrar a mano con `exp://<IP de la PC>:8081`. |
| `npm run web` | Inicia la aplicación web local. |
| `npm run typecheck` | Comprueba tipos sin generar archivos de compilación. |
| `npm test -- --runInBand` | Ejecuta las pruebas Jest. |
| `npm run test:coverage -- --ci` | Ejecuta Jest con la cobertura del cotizador y su umbral. |
| `npm run test:cobertura:app` | Mide la cobertura de toda la app, sin umbral (informativa). |
| `npm run build:web` | Exporta la Web App a `dist/`. |
| `npm run verify:backend` | Consulta `/api/salud` en la API configurada. No prueba login ni operaciones de negocio. |

Para abrir la versión de desarrollo ejecutá `npm run web` y usá la dirección que informe Expo. Para comprobar la exportación, ejecutá `npm run build:web` y serví `dist/` con un servidor estático; abrir el archivo HTML directamente no equivale al despliegue web.

Jest corre dos grupos (`jest.config.js`): **lógica**, con `ts-jest`, para el cotizador, los helpers y los servicios (`*.test.ts`), y **pantallas**, con `jest-expo` y Testing Library (`*.test.tsx`, preparación en `src/__pruebas__/`), para componentes renderizados: el botón, la tarjeta de cotización con una cotización real de Boxy, la entrega con PIN y foto, el login con verificación en dos pasos y con contraseña temporal, el pedido de recuperación, el formulario de tarjeta, las direcciones que sugiere Boxy, la corrección de una respuesta en la charla, el marco de las pantallas en el teléfono (`AppShell.test.tsx`) y una auditoría de contraste y texto ampliable de Boxy y del pago (`contraste.test.tsx`: cada texto llega a 4,5:1 contra su fondo real, en los dos temas, y ninguno queda dentro de un contenedor de tamaño fijo ni con el escalado de fuente bloqueado). Hoy son 325 pruebas de lógica y 46 de pantallas. El umbral de `jest.config.js` se aplica a la cobertura del cotizador (tarifas, cargas, direcciones y NLP, 98,7 % de líneas); la de toda la app (34 % de líneas) se mide aparte con `jest.cobertura-app.config.js`, que cuenta cada archivo una sola vez, y la CI la publica en el resumen sin frenar.

### Publicación web

El [workflow web](../.github/workflows/web.yml) exporta Expo y publica en GitHub Pages cuando cambian los archivos definidos en `main`. Usa `EXPO_BASE_URL=/Logitrak`, la URL de API y las variables de Maps/Sentry configuradas en GitHub Actions. La exportación manual no se publica por sí sola.

El workflow copia `dist/index.html` a `dist/404.html` para que las rutas desconocidas vuelvan a la aplicación. La API permanece desplegada por separado en Render; la exportación de Expo no genera ni inicia un backend.

Los perfiles de EAS y la instalación Android/iOS se explican únicamente en la [guía Mobile App](../docs/mobile/README.md).

## Limitaciones y documentación

- Los cupones vigentes se eligen en la pantalla de pago, con su vencimiento al lado del código, y el total muestra el descuento. `helpers/cupones.ts` trata como vencido un cupón pasado de fecha aunque el servidor todavía no lo haya marcado.
- Los vencimientos de pedidos impagos, ofertas y compensaciones dependen de trabajos del servidor, no de mantener abierta esta aplicación.
- El email nuevo de Mi Perfil no se confirma con un código, porque no hay proveedor de correo.
- Los métodos de pago y de cobro no se guardan (pendiente #22).
- El historial del chofer tiene un límite de 100 asignaciones. Ver [cálculos y agregación pendiente](#estadísticas-del-chofer).
- La cobertura de pantallas es baja (34 % de toda la app): las pruebas renderizadas cubren el ingreso, la cotización con Boxy, el pago, la entrega, la postulación con el teléfono y la descarga de datos, no todas las pantallas.

Ver [pendientes](../docs/pendientes-logitrak.md), [plan de pruebas](../docs/qa/plan-de-pruebas-cotizador.md), [mantenimiento](../docs/qa/plan-de-mantenimiento.md) y [roadmap](../docs/ROADMAP.md). Los prototipos (5 y 6), los casos de uso (4) y el diseño de la app (12 y 13) están en [análisis y diseño](../docs/seminario/README.md).

`node_modules/`, `dist/`, archivos de entorno reales y credenciales de build están excluidos por las reglas de Git. Las dependencias y la exportación se regeneran desde los archivos versionados.
