# 18. Manual de usuario

Cómo se usa Logitrak según el rol: **cliente**, **chofer** y **equipo** (administración y soporte). Las capturas son de la Web App en un celular, con datos de ejemplo cargados en un entorno local; la APK de Android se ve y se usa igual, con las diferencias que se indican.

## 1. Cómo entrar

| Desde | Cómo |
|---|---|
| **Computadora o celular** | Abrí **https://ccchimi.github.io/Logitrak/** en el navegador. En el celular podés agregarla a la pantalla de inicio (Chrome: menú ⋮ → *Agregar a pantalla principal*; Safari: Compartir → *Agregar a inicio*). |
| **Android (APK)** | Descargá **[Logitrak-1.0.0.apk](https://github.com/ccchimi/Logitrak/releases/download/v1.0.0-tesis/Logitrak-1.0.0.apk)** desde el celular, abrilo y aceptá instalar apps de fuentes desconocidas cuando el teléfono lo pida. |

La primera pantalla es la portada. Al pie están los **Términos y condiciones**, la **Política de privacidad**, el **Botón de arrepentimiento** y el enlace para eliminar la cuenta; se pueden leer sin iniciar sesión.

| Portada | Ingreso | Registro |
|---|---|---|
| ![Portada](img/manual/01-portada.jpg) | ![Ingreso](img/manual/02-ingreso.jpg) | ![Registro](img/manual/03-registro.jpg) |

### 1.1 Crear una cuenta

1. En la portada tocá **Empezar ahora** y después **Registrate**.
2. Completá nombre completo, usuario y contraseña (mínimo 8 caracteres) dos veces.
3. Marcá la casilla **Leí y acepto los términos y condiciones y la política de privacidad**. Sin marcarla no se puede crear la cuenta. Los dos documentos se abren tocando su nombre.
4. Tocá **Crear cuenta** e iniciá sesión con tu usuario y contraseña.

Todas las cuentas nuevas son de **cliente**. Para ser chofer, el cliente se postula desde su perfil (sección 3.1).

### 1.2 Iniciar sesión y recuperar la contraseña

- Ingresá con tu usuario (o email) y contraseña. Las cuentas del equipo pueden tener **verificación en dos pasos**: después de la contraseña se pide el código de 6 dígitos de la app autenticadora.
- **¿Te olvidaste la contraseña?** Dejá tu usuario y un email o teléfono de contacto. Soporte verifica que la cuenta es tuya y te da una **contraseña temporal**, que vence en 24 horas; al entrar con ella, la app te pide elegir una nueva.
- Si cambian los términos, al entrar aparece un aviso para aceptar la versión nueva (o cerrar sesión).

## 2. Cliente

### 2.1 Pantalla de inicio

Muestra tus envíos con su estado (pendiente, en viaje, entregado), un buscador, filtros por estado y el acceso a **Boxy** para cotizar. Abajo está la barra con **Dashboard**, **Cuponera**, **Pago** y **Perfil**; la campana de arriba abre las notificaciones.

![Inicio del cliente](img/manual/04-inicio-cliente.jpg)

### 2.2 Cotizar con Boxy

1. Tocá **Cotizar un envío con Boxy** (o escribile en el recuadro amarillo).
2. Boxy pregunta de a un dato y verifica cada uno en el momento: **punto de retiro**, **punto de entrega**, **qué vas a enviar**, **peso**, **cantidad de bultos** y, opcionalmente, **largo, ancho y alto** (se pueden saltar).
3. Si te equivocaste, tocá **Tocá para corregir** debajo de tu respuesta.
4. Al terminar muestra la **cotización desglosada**: vehículo asignado, cargo base, flete por peso, manipuleo, recorrido y ajustes, con el horario estimado y la explicación de por qué eligió ese vehículo. La tarifa vale 15 minutos.
5. Tocá **Confirmar y Solicitar Chofer** para crear el envío.

| Boxy pregunta | Cotización |
|---|---|
| ![Boxy](img/manual/05-boxy.jpg) | ![Cotización de Boxy](img/manual/06-boxy-cotizacion.jpg) |

### 2.3 Pagar

Después de confirmar se abre el pago. Con **Mercado Pago** se va al checkout (en la APK, al navegador del teléfono) y al volver el envío queda **pagado**. Hasta pagarlo, ningún chofer lo ve; los pedidos sin pagar vencen a los 5 minutos.

> En esta versión Mercado Pago funciona con **credenciales de prueba**: no hay cobros reales.

### 2.4 Seguir el envío

- **Detalle del envío:** estado, recorrido, distancia, qué se envía y el **PIN de entrega**. El PIN se lo das solo a quien recibe el paquete: el chofer lo necesita para cerrar la entrega, y nadie de Logitrak te lo va a pedir.
- **Seguimiento:** el mapa con el recorrido y la **ubicación del chofer en tiempo real**, más su nombre y vehículo.
- **Chat:** desde el detalle, **Abrir el chat** para hablar con el chofer mientras dura el viaje; se pueden mandar fotos.

| Detalle | Chat | Seguimiento |
|---|---|---|
| ![Detalle del envío](img/manual/07-detalle-envio.jpg) | ![Chat con el chofer](img/manual/08-chat.jpg) | ![Seguimiento en el mapa](img/manual/09-seguimiento.jpg) |

### 2.5 Después de la entrega

- **Comprobante:** desde el detalle se descarga el comprobante del envío en PDF.
- **Calificar al chofer:** con el envío entregado, de 1 a 5 estrellas con un comentario opcional (una sola vez).
- **Cancelar:** se puede cancelar desde el detalle mientras ningún chofer lo haya aceptado; si estaba pago, se devuelve el importe. Si ya lo aceptó un chofer, escribí a Soporte.
- **Cuponera:** si un envío no cumple el plazo comprometido, te llega un cupón de descuento automáticamente.

### 2.6 Historial, perfil y soporte

- **Historial:** todos tus envíos con totales, cumplimiento del plazo y búsqueda por código o dirección.
- **Mi perfil:** cambiar nombre, email, teléfono y contraseña (siempre con la contraseña actual; el chofer no cambia su nombre, que es el de su DNI), tema claro u oscuro, modo silencioso, **Descargar mis datos** (un .zip con todo, fotos incluidas) y **Eliminar cuenta**.
- **Centro de ayuda (Soporte):** elegí el tema (envío demorado, dañado, pagos, facturación, cuenta, chofer u otro). Primero responde Boxy; si no alcanza, la consulta pasa a una persona del equipo en el mismo hilo.

| Historial | Mi perfil | Centro de ayuda |
|---|---|---|
| ![Historial](img/manual/10-historial.jpg) | ![Mi perfil](img/manual/11-perfil.jpg) | ![Soporte](img/manual/12-soporte.jpg) |

## 3. Chofer

### 3.1 Postularse

Desde **Mi perfil → Postularme como chofer**: datos personales, vehículo, documentación y verificación de identidad.

- **En la APK:** se escanea el código del DNI, se toma la selfie y se hace la prueba de vida con la cámara.
- **En la Web App (computadora):** aparece un **QR**; se escanea con el celular, que hace el escaneo del DNI y la selfie y se los pasa a la computadora.

En el paso **Documentación** se cargan, con una foto de cada uno, los papeles que pide la normativa argentina:

| Documento | Qué se completa |
|---|---|
| Licencia de conducir | Categoría (A para moto; B1 o superior para utilitario y furgón; C o E para camión) y vencimiento |
| Cédula del vehículo | Patente, marca y modelo, y año |
| Seguro | Aseguradora, número de póliza, vencimiento y confirmación de que cubre el uso comercial |
| VTV o RTO | Vencimiento. Un vehículo de hasta 3 años puede marcar que todavía no la debe |
| Certificado de antecedentes penales | Fecha de emisión (tiene que tener menos de 90 días; se pide en línea en argentina.gob.ar) |
| Constancia de ARCA | CUIT y condición: monotributo o responsable inscripto |

Cuando la postulación se aprueba, la cuenta pasa a ser de chofer. El equipo revisa cada documento.

### 3.2 Mi documentación

En el inicio del chofer, la tarjeta **Mi documentación** muestra si todo está en regla y lleva a la pantalla donde se ve el estado de cada documento (**en revisión**, **aprobado**, **por vencer**, **vencido** o **rechazado**, con el motivo) y se carga el nuevo. La app avisa **30 y 7 días antes** de cada vencimiento y el día que vence. Mientras falte un documento, esté vencido o haya sido rechazado, **no llegan ofertas de envío**.

### 3.3 Recibir y hacer viajes

1. En el inicio, activá **Disponible · Recibís ofertas de envío**. Las ofertas que aparecen son de envíos pagos que tu vehículo puede llevar.
2. Tocá **Tomar este envío**. Se puede llevar un viaje a la vez.
3. Mientras dura el viaje compartís tu ubicación y el cliente te ve en el mapa. **En la APK** podés activar que se siga compartiendo **con la app minimizada**; aparece una notificación fija que lo indica y se apaga sola al entregar.
4. Registrá el **retiro** del paquete y usá el **chat** para coordinar con el cliente.
5. Al llegar, pedile el **PIN** a quien recibe, sacá una **foto de comprobante** y tocá **Confirmar entrega**. Después de 5 PIN incorrectos el PIN se bloquea y lo desbloquea el equipo.

| Inicio del chofer | Viaje en curso |
|---|---|
| ![Inicio del chofer](img/manual/13-inicio-chofer.jpg) | ![Viaje en curso](img/manual/14-viaje-en-curso.jpg) |

### 3.4 Cobros

En **Cobro** (barra de abajo) cargás tu cuenta: **titular**, **CUIT o CUIL** y **CBU o CVU** (22 números; la app los valida). Por cada viaje entregado te corresponde la **tarifa menos la comisión de Logitrak**, y se te transfiere **72 horas después de la entrega**, el plazo que tiene el cliente para reclamar. Ahí ves cuánto tenés **por cobrar** y cuánto **cobraste**, viaje por viaje. En **Estadísticas** están tus ganancias, viajes y calificaciones.

![Cobros del chofer](img/manual/15-cobros.jpg)

## 4. Equipo: administración y soporte

Las cuentas del equipo entran al **panel** en lugar del inicio de cliente. El rol **admin** ve y hace todo; el rol **soporte** atiende consultas y ve pedidos, pero no mueve dinero ni cambia roles.

- **Panel:** pedidos de las últimas 24 h, activos, pendientes y entregados, la serie por día y los atajos. Arriba aparecen las tarjetas que piden acción: **devoluciones** que hay que hacer a mano, **pagos a choferes** para transferir (con la cuenta de cada chofer y el botón **Ya lo transferí** para registrar el número de operación) **documentación de choferes** para revisar (con la foto de cada documento y los botones **Aprobar** y **Rechazar**, que pide el motivo que verá el chofer) **pedidos de arrepentimiento** y **consultas de soporte**, con un botón que abre la bandeja para responderlas (entre ellas, los pedidos para recuperar una cuenta).
- **Todos los pedidos:** búsqueda por código, filtros por estado, fechas y más; desde cada pedido se puede reembolsar, archivar o desbloquear el PIN.
- **Todos los usuarios:** cuentas por rol, búsqueda, cambio de rol, edición de datos, **contraseña temporal** para quien la pidió por Soporte y documentos de verificación de los choferes (solo admin).
- **Soporte:** las consultas escaladas, para responder en el mismo hilo y cerrarlas.

| Panel | Todos los pedidos | Todos los usuarios |
|---|---|---|
| ![Panel del admin](img/manual/16-panel-admin.jpg) | ![Todos los pedidos](img/manual/17-todos-los-pedidos.jpg) | ![Todos los usuarios](img/manual/18-usuarios.jpg) |

## 5. Páginas legales y botón de arrepentimiento

Se abren desde el pie de la portada, sin iniciar sesión, o con un link directo:

| Página | Link |
|---|---|
| Términos y condiciones | https://ccchimi.github.io/Logitrak/?pagina=terminos |
| Política de privacidad | https://ccchimi.github.io/Logitrak/?pagina=privacidad |
| Eliminar tu cuenta | https://ccchimi.github.io/Logitrak/?pagina=eliminar-cuenta |
| Botón de arrepentimiento | https://ccchimi.github.io/Logitrak/?pagina=arrepentimiento |

El **botón de arrepentimiento** permite revocar la contratación dentro de los 10 días corridos (Ley 24.240): nombre, email o teléfono, y opcionalmente el código del envío. Al enviarlo se recibe un código `ARR-…` en el momento y el pedido le llega al equipo.

![Botón de arrepentimiento](img/manual/19-arrepentimiento.jpg)

## 6. Problemas frecuentes

| Problema | Qué hacer |
|---|---|
| La app tarda en responder la primera vez | La API está en un plan gratuito que se suspende sin uso; la primera respuesta puede tardar hasta un minuto. |
| No aparece ningún chofer para mi envío | Verificá que el envío esté **pagado**. Las ofertas vencen si nadie las toma a tiempo y el pago se devuelve. |
| El chofer no recibe ofertas | Activá **Disponible** en el inicio y verificá que el vehículo cargado pueda llevar la carga. |
| El PIN se bloqueó | Lo desbloquea el equipo desde el pedido; escribí a Soporte. |
| No llegan notificaciones al teléfono | Las notificaciones push funcionan en la **APK**; en la Web App se ven en la campana. Revisá que estén permitidas en el teléfono. |
| El mapa no muestra la ruta por calles | Depende de la configuración de Google en el servidor; los puntos de retiro y entrega se ven igual. |
