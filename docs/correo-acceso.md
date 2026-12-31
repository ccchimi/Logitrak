# Verificación y recuperación de cuentas

## Cambio de correo desde el perfil

Aplicar la migración 1795140000000. Para reemplazar la dirección, editar el correo por separado, abrir el enlace recibido en la nueva casilla e ingresar la contraseña actual. La dirección anterior sigue vigente hasta confirmar. La actualización de usuario y ficha de chofer es una sola operación. Un cambio de clave o rol invalida el enlace. Se puede pedir otro tras un minuto y vence a los 15 minutos.

Sin proveedor, un reemplazo devuelve un error y conserva la dirección anterior. El primer correo de una cuenta sin dirección todavía se puede registrar sin proveedor, pero no sirve para recuperar el acceso hasta verificarlo. Un cliente puede quitar su correo. La postulación de chofer debe respetar la dirección ya registrada.

La migración 1795130000000 deja todos los correos anteriores sin verificar. El autoservicio es para clientes y choferes sin doble factor ni contraseña temporal. Soporte mantiene su circuito anterior.

## Configuración de la API

Configurar en el servidor, sin exponer secretos a Expo ni a GitHub Pages.

- RESEND_API_KEY con permisos de envío.
- CORREO_REMITENTE con una dirección del dominio verificado en Resend.
- URL_WEB_ACCESO con la raíz HTTPS de la aplicación web, incluida la subcarpeta de despliegue. Para la web de GitHub Pages usar https://ccchimi.github.io/Logitrak/ sin consulta ni fragmento.

Desactivar seguimiento de clics y redirecciones del proveedor en los correos de acceso. Sin configuración completa la API responde 503 y sigue disponible la recuperación por soporte.

## Validación antes de habilitar

1. En staging usar una cuenta de prueba y una bandeja propia. Guardar el correo en Perfil. Solicitar la verificación y abrir el enlace. Confirmar con la contraseña actual. Abrir el correo por sí solo no consume el enlace.
2. En Recuperar acceso ingresar el usuario y solicitar el enlace. El formulario de soporte no determina la dirección de destino. La respuesta tampoco confirma si existe la cuenta. El envío se intenta en segundo plano sin cola persistente.
3. Probar el enlace en un navegador y elegir una clave nueva. Repetir con un enlace vencido, usado y con dos solicitudes simultáneas. Solo puede aplicarse una vez. Las sesiones de renovación quedan revocadas. Los tokens de acceso ya emitidos pueden seguir vigentes hasta su vencimiento.
4. Cambiar el correo y comprobar que requiere otra verificación. Un enlace vence a los 15 minutos o cuando se reemplaza. No pedir enlaces por chat ni copiar su contenido a logs.
