# Política de tratamiento, conservación y eliminación de datos personales

Respuesta a la observación del Parcial 2: *"profundizar las políticas de tratamiento, conservación y eliminación de información personal, especialmente los documentos de identidad, las fotografías faciales y los datos de geolocalización"*. Describe lo que hace el sistema hoy (25/11/2026), no una intención: cada punto remite al código que lo cumple. El marco es la Ley 25.326 de Protección de Datos Personales; este documento no certifica su cumplimiento legal.

## Principios

- **Mínimo necesario:** se pide cada dato solo para la función que lo usa. Por ejemplo, la postulación rechazada no guarda las fotos: solo se suben si la verificación se aprueba (`rutas/choferes.js`).
- **Acceso por permiso, no por pantalla:** el backend comprueba el permiso en cada pedido (`middleware/permisos.js`) y las políticas RLS limitan lo que cada usuario lee en tiempo real.
- **Archivos privados:** las fotos están en un bucket privado y se muestran con links firmados que vencen a los 5 minutos.
- **Plazos automáticos:** lo que no hace falta conservar se borra solo (`servicios/retencion.js`, trabajo diario `aplicar-retencion`).
- **Derechos del titular:** el usuario descarga todos sus datos en un .zip, con las fotos y los adjuntos (`POST /api/perfil/exportar`, derecho de acceso) y puede eliminar su cuenta (`POST /api/perfil/eliminar-cuenta`, derecho de supresión).

## Qué dato, quién lo ve y cuánto se conserva

| Dato | Para qué | Quién accede | Conservación y eliminación |
|---|---|---|---|
| **Foto del DNI y selfie** del chofer | Verificar la identidad al postularse | Solo el admin (permiso `choferes.ver_documentos`), con links firmados de 5 minutos. Soporte y el propio chofer no las ven. | Mientras exista la cuenta de chofer, porque respaldan su habilitación. Se borran al eliminar la cuenta (`servicios/eliminacionCuenta.js`). Si la postulación se rechaza, no se guardan. |
| **Escaneo del DNI hecho con el teléfono** (código del DNI, selfie y foto del frente, mientras viajan a la computadora) | Postularse desde la computadora con la cámara del teléfono | Nadie: el teléfono lo manda con un código de un solo uso y solo la computadora de la misma cuenta lo retira (de la base se guarda el hash del código) | Se borra de la base **al retirarlo**; si nadie lo retira, al vencer el código (**15 minutos**), con el trabajo diario de retención. El registro del código se borra un día después. |
| **Documentación del chofer** (licencia con categoría y vencimiento; cédula con patente, marca, modelo y año; seguro con aseguradora, póliza y vencimiento; VTV/RTO; certificado de antecedentes con fecha de emisión; constancia de ARCA con CUIT y condición fiscal; y la foto de cada uno) | Habilitarlo a trabajar según la normativa argentina y avisarle antes de que venza cada documento | El chofer ve sus datos y el estado de cada documento (no la foto ya subida). Solo el admin (permiso `choferes.ver_documentos`) ve las fotos, con links firmados de 5 minutos. | Mientras exista la cuenta de chofer. Al renovar un documento, la foto anterior se borra (`anotarParaBorrar`). Todo se borra al eliminar la cuenta (`servicios/eliminacionCuenta.js`) y se incluye en la exportación de datos. |
| **Datos del DNI** (número, nombre leído del código) | Evitar dos fichas con el mismo DNI y validar el nombre | Admin | Mientras exista la ficha; al eliminar la cuenta se anonimizan. |
| **Ubicación GPS del chofer** | Que el cliente vea el envío en el mapa | El cliente de ese envío, el chofer y el equipo (RLS de `ubicaciones_chofer`) | Se guarda **solo la última posición** del viaje en curso (no hay historial) y se borra al terminar, cancelarse o cambiar de chofer el envío. El seguimiento en segundo plano es opcional y se apaga al terminar el viaje. |
| **Foto de comprobante de entrega** | Probar que el envío se entregó | El cliente del envío, el chofer y el equipo | **180 días** desde la entrega (`RETENCION_FOTOS_ENTREGA_DIAS`); después se borra sola. También se borra si el cliente elimina su cuenta. |
| **PIN de entrega** | Que solo quien recibe confirme la entrega | El cliente, hasta que se entrega | Se borra al completar la entrega. |
| **Fotos del chat del envío** | Coordinar el retiro y la entrega | El cliente y el chofer del envío; el equipo ante un reclamo | **90 días** desde que el envío termina (`RETENCION_FOTOS_CHAT_DIAS`); el mensaje queda con un aviso. Se borran también al eliminar la cuenta. |
| **IP y navegador de los ingresos** (`auditoria_accesos`) | Seguridad: detectar ingresos sospechosos | Solo el equipo, desde la base | Se anonimizan a los **365 días** (`RETENCION_AUDITORIA_DIAS`); queda el registro del intento sin datos de conexión. Al eliminar la cuenta se anonimizan en el momento. |
| **Nombre, email y teléfono** | Contactar al usuario y mostrar el envío | El usuario y el equipo | Mientras exista la cuenta; al eliminarla se anonimizan. |
| **Direcciones de retiro y entrega** | Cotizar y hacer el envío | El cliente, el chofer asignado y el equipo | Se conservan con el envío como registro de la operación; al eliminar la cuenta se reemplazan por un texto genérico. |
| **Cuenta de cobro del chofer** (CBU/CVU, titular, CUIT/CUIL) y sus **liquidaciones** | Transferirle lo que le corresponde por cada viaje | El chofer y el admin (permiso `pagos.gestionar`); el chofer ve la cuenta abreviada en sus cobros | La cuenta se borra al eliminar la cuenta (no se puede eliminar con cobros pendientes). Las liquidaciones quedan como registro contable, sin la cuenta. |
| **Pagos** | Cobrar y devolver | El cliente y el admin | Se conservan como registro contable; al eliminar la cuenta se quitan los últimos dígitos de la tarjeta y el detalle del proveedor. La app nunca guarda el número completo de la tarjeta. |
| **Pedidos del botón de arrepentimiento** (nombre, contacto y código del envío) | Revocar la contratación sin iniciar sesión (Res. 424/2020) | El equipo con permiso `soporte.atender` | Mientras está pendiente. Ya atendido, a los **3 años** (`RETENCION_ARREPENTIMIENTOS_DIAS`, lo que tardan en prescribir los reclamos de consumo) se borran el nombre, el contacto y el comentario; quedan el código, el envío y las fechas. |
| **Sesiones** (con IP y navegador) y **teléfonos para avisos** | Mantener la sesión y mandar notificaciones | Nadie del equipo los usa directamente | Las sesiones vencen a los 30 días y las vencidas se borran cuando el usuario vuelve a ingresar; todas se borran al eliminar la cuenta. Los tokens de avisos se borran al cerrar sesión, cuando el servicio los rechaza o al eliminar la cuenta. |

## Cómo se borra un archivo

Al vencer un plazo o al eliminar una cuenta, el archivo se anota en `archivos_por_borrar` y se intenta borrar en el momento. Si Storage no responde, el trabajo `borrar-archivos` lo reintenta cada hora hasta 10 veces; después queda en esa tabla para revisarlo a mano. Así un problema del proveedor no deja archivos olvidados.

## Pendiente

- Definir con el equipo si el DNI y la selfie deben borrarse también cuando un chofer deja de serlo sin eliminar su cuenta (hoy se conservan hasta eliminarla).
- Revisar esta política con un asesor legal antes de operar con usuarios reales. La versión para los usuarios está en la app ("Política de privacidad", [legal.md](legal.md)).
