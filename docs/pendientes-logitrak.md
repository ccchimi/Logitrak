# Pendientes de Logitrak

Lista de tareas pendientes y limitaciones conocidas. Lo que ya está implementado
y verificado se saca de acá; el historial queda en los commits.

**Alcance (26/12/2026).** La tesis se aprobó el 23/12/2026. El objetivo ahora
es preparar un lanzamiento comercial: el orden de trabajo está en la
[hoja de ruta hacia el lanzamiento](lanzamiento.md). Los puntos marcados como
**plan a futuro** necesitan antes una decisión del equipo (sociedad, dominio,
proveedores).

Otros documentos con pendientes de un tema puntual:

- [Integraciones](integraciones.md): qué es real, qué está simulado y qué
  configuración tiene que cargar el equipo en cada servicio.
- [Política de datos](politica-de-datos.md#pendiente): datos personales.
- [Conclusiones de QA](qa/conclusiones-qa.md#4-qué-haríamos-distinto) y
  [plan de mantenimiento](qa/plan-de-mantenimiento.md#4-estado-de-implementación):
  pruebas de carga y tiempo de carga en el celular (la protección de la rama
  y la auditoría bloqueante en la CI se resolvieron el 26/12/2026).
- [Pruebas de usabilidad](qa/pruebas-de-usabilidad.md#4-backlog): los cuatro
  tickets que salieron de las sesiones con usuarios.
- Sección de limitaciones de cada README ([raíz](../README.md),
  [backend](../backend/README.md), [frontend](../frontend/README.md)).
- [Roadmap](ROADMAP.md): ideas a futuro, no pendientes.
- [Términos, privacidad y botón de arrepentimiento](legal.md#qué-falta-antes-de-lanzar):
  datos del responsable, revisión legal, inscripción de la base y facturación.

1. Reembolsos reales de Mercado Pago sin verificar. El pago de punta a punta ya
   funciona (probado desde mobile con el usuario comprador). El reembolso no se
   pudo probar: las cuentas de prueba no tienen permitido reembolsar y la API
   devuelve 401 "Unauthorized use of live credentials". El código lo maneja como
   falla permanente —cancela el envío pero no marca el dinero como devuelto— y
   `MP_REEMBOLSOS_SIMULADOS=true` permite ejercitar el flujo completo en pruebas.
   Queda verificarlo recién con credenciales productivas.
2. Confirmar un email o teléfono nuevo con un código antes de guardarlo. Hoy
   se cambian con la contraseña, sin confirmación; hace falta un proveedor de
   correo o SMS (el mismo del punto de los mails).

<!-- El 3 se resolvió el 28/11/2026 (escaneo del DNI desde el teléfono con un QR). -->

4. Push en iOS. Realtime y push en Android ya funcionan en producción
   (Storage, Realtime y FCM configurados; push probado en un teléfono real con
   el build de desarrollo). Para iOS falta una cuenta de Apple Developer y las
   credenciales de APNs en EAS. Para Play Store, el build `production` ya se
   genera con `eas build --platform android --profile production` (las
   variables, incluida la clave de Maps para Android, están en EAS). Los
   pasos de la Play Console están en [mobile/play-store.md](mobile/play-store.md).

<!-- El 5 se resolvió el 29/11/2026: Storage se prueba de punta a punta con un Storage falso (storage.test.js). -->

6. Verificar la firma del webhook con notificaciones reales de Mercado Pago.
   El backend ya exige la firma (`MP_WEBHOOK_SECRET`) y está probado con
   vectores calculados aparte, pero falta confirmar en Render que los avisos que
   llegan por el `notification_url` de las preferencias traen `x-signature`. Si
   no la trajeran, se rechazan con 401 y el pago se confirma igual por consulta.
7. Backend en Render plan Free: el spin-down por inactividad afecta los webhooks
   de pago. Desde el 03/12/2026 una tarea de GitHub Actions
   (`.github/workflows/mantener-api.yml`) consulta la API cada 10 minutos para
   que no se duerma, y avisa por mail si no responde. Igual conviene un plan
   pago: Free tiene 0,1 CPU y la [prueba de carga](qa/pruebas-de-carga.md)
   muestra que unos pocos ingresos simultáneos ya pueden tardar segundos.
8. Aplicar las restricciones de las claves de Google en la Cloud Console (no
    se puede hacer desde el código). Desde el Hito 0.6 la ruta del móvil la
    calcula el backend, así que la clave de Directions ya no viaja en la app.
    Falta: restringir la de Android a `com.logitrak.frontend` + SHA-1 y solo
    Maps SDK for Android; la web a `https://ccchimi.github.io/*` y solo Maps
    JavaScript y Directions; la del servidor (`GOOGLE_DIRECTIONS_KEY` en Render)
    solo a Directions. Después, rotar la clave de Directions vieja, que estuvo
    expuesta en versiones anteriores de la app. (El 03/12/2026 se borró
    `EXPO_PUBLIC_GOOGLE_DIRECTIONS_KEY` de los tres entornos de EAS; en GitHub
    ya no estaba. Queda en el `.env` local del frontend, que no se sube.)
    **Falta además la clave del mapa en la Web App:** el workflow lee
    `EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY` de los secretos del repositorio, que no
    existe, así que el mapa del seguimiento no carga en la web. Se carga con
    `gh secret set EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY` (pide el valor).
9. Verificación de identidad tiers 2 y 3 (prueba de vida y comparación facial).
    La prueba de vida con ML Kit funciona solo en un build nativo, no en Expo Go
    ni en la web, y se exige con `LIVENESS_REQUERIDO=true`. La comparación facial
    del servidor necesita instalar `@tensorflow/tfjs-node` y los modelos en
    `backend/models`; hoy no corre en Render.
10. Sesión en la web: el refresh token queda en localStorage, protegido por
    la rotación y la detección de reuso. Lo más seguro sería una cookie
    `HttpOnly`, que necesita servir la Web App y la API desde el mismo dominio.
<!-- El 11 se resolvió el 26/12/2026: se quitó el token largo de compatibilidad (JWT_EXPIRA). -->

<!-- Los números no se reutilizan porque otros documentos los citan: el 12 se resolvió el 28/11/2026. -->

13. Builds nativos después del salto a Expo SDK 58. La app pasó de SDK 54 a
    58 de a una versión (React Native 0.88, New Architecture obligatoria). Falta
    generar un build de desarrollo nuevo de Android, porque el instalado es de
    SDK 54, y probar en el teléfono la cámara, el mapa y la prueba de vida con
    `@react-native-ml-kit/face-detection`, que no figura como probada con la New
    Architecture. Ese build también tiene que incluir `expo-secure-store` para
    que la sesión pase al llavero del teléfono, y en él hay que probar que el
    chofer comparte su GPS y el cliente lo ve moverse. Quedan 6
    vulnerabilidades moderadas en herramientas de build (`glob`, `minimatch`),
    ninguna en el código que llega al teléfono.
14. Contraseñas de los admins de producción. El código ya no siembra admins
    con contraseña conocida: si la base no tiene ninguno, crea el primero con
    `ADMIN_INICIAL_USUARIO` y `ADMIN_INICIAL_CONTRASENA`. Las cuentas que ya
    existen no cambian: si alguna tiene la contraseña igual al usuario, el log
    de Render lo avisa al arrancar ("Hay administradores con la contraseña
    igual al usuario"). Cada admin tiene que cambiarla desde Mi Perfil.
15. Activar Sentry: crear en sentry.io un proyecto de Node y uno de React
    Native (el plan gratis alcanza), cargar `SENTRY_DSN` en Render y
    `EXPO_PUBLIC_SENTRY_DSN` en el `.env` de la app y como variable del repo
    (Settings > Secrets and variables > Actions > Variables) para la Web App.
    Para ver los errores del móvil con el código original hay que agregar
    `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` y `SENTRY_PROJECT` como secretos de EAS.
16. Configurar en Render el health check del servicio en `/api/salud/vivo`
    (Settings > Health Check Path) y, si se arma staging, crear un segundo
    servicio con `ENTORNO=staging` y su propia base y credenciales.
17. **Plan a futuro.** Mails: para mandar las notificaciones y el comprobante
    del envío también por mail hace falta un proveedor de correo y que el
    email del cliente esté confirmado (punto 2): el registro no lo pide y el
    que se carga en Mi Perfil se guarda sin confirmar. La bandeja en la app, el
    push y el comprobante en PDF descargable ya están. El proveedor elegido es
    **Resend** (plan gratis: 100 mails por día y 3.000 por mes). Pasos: crear
    la cuenta en resend.com, comprar un dominio propio (un `.com.ar` en NIC
    Argentina pide el CUIT/CUIL de quien lo registra; un `.com` o `.app` cuesta
    unos USD 10 a 15 por año), verificarlo con los registros DNS que indica
    Resend, crear una API key y cargarla en Render como `RESEND_API_KEY`.
    Después se programan el envío del comprobante, la confirmación del email
    (punto 2) y la recuperación por link (punto 25).
18. GPS del chofer en segundo plano: el código está, pero hay que probarlo en
    el build nuevo de Android (no funciona en Expo Go) y declarar el uso de
    la ubicación en segundo plano para Play Store. En producción, el
    03/12/2026 se verificó la configuración: `ubicaciones_chofer` está en la
    publicación de Realtime y su política solo deja leer la posición de un
    envío asignado o en viaje a quien puede ver ese envío. Falta verlo
    funcionar con un viaje real.
19. Chat del envío: en producción, `envio_mensajes` está en la publicación de
    Realtime y su política solo deja leer los mensajes de envíos que la
    persona puede ver (verificado el 03/12/2026). Falta verlo funcionar con un
    viaje real y probar en el teléfono la cámara para mandar fotos.
20. Cargar `GOOGLE_DIRECTIONS_KEY` en Render. Sin esa clave, `/api/salud`
    muestra `googleDirections: no_configurado`, el mapa del seguimiento en el
    teléfono muestra solo los puntos de retiro y entrega, y la cotización usa
    la distancia estimada entre localidades. Con la clave, el servidor cobra
    con la distancia por calle (es la observación del Parcial 2 sobre la
    precisión de las distancias; el código ya está, ver "Cómo se calcula el
    precio" en el README del backend). Después aplicarle las restricciones del
    punto 8.
21. Activar MODO: pedir las credenciales (`MODO_CLIENT_ID`,
    `MODO_CLIENT_SECRET`, `MODO_STORE_ID`) y cargarlas en Render. Sin ellas
    `/api/salud` muestra `modo: no_configurado` y la app no ofrece MODO.
22. Pago a los choferes y tarjetas guardadas. **Desde el 03/12/2026 el
    chofer carga su CBU/CVU en Cobros** y cada entrega genera una liquidación
    (tarifa menos comisión) que se paga 72 h después, si no hay un reclamo
    abierto. Falta elegir y contratar un **proveedor de transferencias a
    CBU/CVU** (un banco o una fintech con API): se suma en
    `backend/src/servicios/pagos/liquidaciones.js` y se activa con
    `PAGOS_CHOFERES_PROVEEDOR`. Mientras tanto el admin transfiere desde el
    banco y lo registra en el panel. Las tarjetas guardadas del cliente
    (`MetodosScreen`) siguen sin guardar datos: necesitan un proveedor que
    tokenice la tarjeta.
23. Validación de identidad con RENAPER: no está implementada (`llamarApiReal`
    lanza un error). Hoy se compara el PDF417 del DNI con el nombre ingresado y
    la selfie; hace falta un convenio o proveedor para la validación oficial.
<!-- El 24 se resolvió el 03/12/2026: en producción no hay rastros de que se haya usado la recuperación vieja (ninguna sesión cerrada por cambio de contraseña, casi sin intentos fallidos; son 4 cuentas del equipo). -->
25. Recuperación de contraseña por mail: hoy la resuelve soporte con una
    contraseña temporal. Con un proveedor de correo (punto 17) y el email
    confirmado (punto 2) puede pasar a un link de un solo uso.
26. La app de Android instalada usa el formato viejo del pedido de
    recuperación: al pedirla muestra "Dejanos un email o un teléfono…" y no
    puede completarla. Se resuelve con el build nuevo del punto 13. Esa app
    tampoco puede registrar cuentas: desde el 01/12/2026 el registro exige
    aceptar los términos (punto 27).
27. **Plan a futuro.** Logitrak no tiene sociedad constituida: los términos y la privacidad
    dicen que es un proyecto en etapa de prueba y que el contacto es Soporte
    (03/12/2026). Antes de operar comercialmente, alguien tiene que figurar
    como responsable (aunque sea una persona monotributista): cargar sus datos
    en `frontend/src/constants/legal.ts` y hacer revisar ambos textos por un
    asesor legal. También inscribir la base de datos en la
    Agencia de Acceso a la Información Pública y definir la facturación. El
    detalle está en [legal.md](legal.md).
28. Contenido de la portada (`frontend/src/constants/contenidoInicio.ts`):
    las estadísticas (98 % a tiempo, más de 50.000 paquetes por mes, 40
    centros de distribución), los logos de clientes, los testimonios, los
    planes con precio y servicios como cadena de frío son de demostración.
    **Decisión del 03/12/2026: se mantienen así**, porque muestran la portada
    completa en la tesis. Antes de una operación comercial real conviene
    reemplazarlos por datos reales (publicidad engañosa, Ley 24.240, art. 9).
    Idea pendiente: que los testimonios y las estadísticas pasen solos, como
    un carrusel con animación automática.
