# Publicar Logitrak en Google Play

Pasos para llevar el build de producción a Play Store. Lo que dice **(vos)** lo tiene que hacer una persona del equipo en la Play Console: necesita la cuenta, pagos o grabar videos. El resto ya está en el repositorio.

## 0. Plazo: la prueba cerrada de 14 días

Si la cuenta de desarrollador es **personal** y se creó después de noviembre de 2023, Google exige una **prueba cerrada con al menos 12 personas durante 14 días seguidos** antes de dejar pedir el acceso a producción. Para lanzar el 15/12/2026, la prueba cerrada tiene que empezar el **1 o 2 de diciembre**. Después de los 14 días se pide el acceso a producción y Google lo revisa, lo que suele tardar unos días más.

Las cuentas de **organización** no tienen este requisito, pero piden un número D-U-N-S de la empresa, que también tarda.

## 1. El build

| Qué | Dónde |
|---|---|
| Perfil | `production` en `frontend/eas.json`: App Bundle (`.aab`), variables del entorno `production` de EAS (API de Render, clave de Maps para Android y `google-services.json` para las notificaciones). |
| Número de versión | Lo sube EAS solo en cada build (`autoIncrement`). La versión visible es `version` en `app.json` (1.0.0). |
| Firma | La clave guardada en EAS (la misma de los builds de desarrollo). En Play Console activar **Firma de apps de Google Play** y usar esta como clave de subida. |
| Comando | `eas build --platform android --profile production`. Para probar en un teléfono sin pasar por Play: `eas build --platform android --profile preview` genera un APK que se instala directo. |
| Subirlo | Descargar el `.aab` desde el link del build y subirlo a la prueba cerrada **(vos)**. También se puede con `eas submit`, que necesita una cuenta de servicio de Google Cloud con acceso a la Play Console. |

Permisos que declara la app (revisados el 01/12/2026): ubicación precisa y aproximada, **ubicación en segundo plano**, **servicio en primer plano de tipo ubicación**, cámara, notificaciones, internet, vibración y arranque del teléfono (para las notificaciones). El micrófono, la ventana superpuesta y el almacenamiento están bloqueados en `app.json` porque la app no los usa.

## 2. Ficha de la tienda (vos)

- **Nombre:** Logitrak
- **Descripción breve** (80 caracteres): *Cotizá tu envío con Boxy, pagá online y seguí al chofer en el mapa.*
- **Descripción completa:**

  > Logitrak conecta a quien necesita enviar cargas o paquetes con choferes verificados.
  >
  > • Cotizá en segundos hablando con Boxy: decile qué mandás, desde dónde y hasta dónde.
  > • Pagá con Mercado Pago sin salir de la app.
  > • Seguí al chofer en el mapa y hablá con él por el chat del envío.
  > • Confirmá la entrega con un PIN y descargá el comprobante.
  > • Si el envío se demora, recibís un cupón de descuento automáticamente.
  >
  > ¿Tenés vehículo? Postulate como chofer desde la app: verificamos tu identidad con el DNI y una selfie.

- **Gráficos:** listos en `frontend/assets/tienda/`: `icono-512.png`, `grafico-funciones.png` (1024 × 500) y dos capturas de la portada en `capturas/`. Conviene sumar capturas de la app instalada (Boxy, seguimiento, chat), sacadas del teléfono con el APK de prueba.
- **Contenido de la portada:** las estadísticas, los logos de clientes, los testimonios y los planes son de demostración y se mantienen para la tesis (pendiente #28). En la revisión de Google puede salir observado.
- **Categoría:** Mapas y navegación, o Empresa. **Email de contacto:** Google lo pide y lo muestra en la ficha; puede ser una casilla creada para el proyecto, no hace falta una personal.

## 3. Contenido de la app (vos)

| Formulario | Qué responder |
|---|---|
| **Política de privacidad** | `https://ccchimi.github.io/Logitrak/?pagina=privacidad` |
| **Acceso a la app** | Todo requiere iniciar sesión: crear una cuenta de cliente y una de chofer **en producción** solo para la revisión de Google y cargar usuario y contraseña ahí, con los pasos para ver el mapa del viaje. |
| **Anuncios** | No tiene anuncios. |
| **Clasificación del contenido** | Cuestionario: sin violencia, sin contenido sexual; tiene chat entre usuarios y comparte la ubicación. |
| **Público objetivo** | Mayores de 18 años. |
| **Eliminación de la cuenta** | Desde la app (Mi perfil → Eliminar cuenta). Link web que pide Google: `https://ccchimi.github.io/Logitrak/?pagina=eliminar-cuenta`. |
| **Funciones financieras / gobierno / salud** | No. Los pagos los procesa Mercado Pago. |

### Seguridad de los datos

Sale de la [política de datos](../politica-de-datos.md). Datos que se recopilan, **ninguno se comparte con terceros para publicidad** y todos viajan cifrados:

| Tipo de dato (categoría de Google) | Para qué | ¿Opcional? |
|---|---|---|
| Nombre, email, teléfono (información personal) | Cuenta y avisos del envío | Email y teléfono, sí |
| Ubicación precisa | Mostrar al chofer en el mapa durante el viaje (solo choferes) | Solo para choferes |
| Fotos (DNI, selfie, foto de entrega, fotos del chat) | Verificar identidad, probar la entrega, coordinar | DNI y selfie, solo choferes |
| Mensajes en la app (chat y soporte) | Coordinar el envío y atender reclamos | Sí |
| Historial de compras (pagos de envíos) | Cobrar y devolver | No |
| Información financiera: cuenta bancaria (CBU/CVU y CUIT) | Pagarle al chofer lo que le corresponde por cada viaje (solo choferes) | Solo para choferes |
| Identificadores del dispositivo (token de notificaciones) | Avisos push | Sí |
| Registros de fallas | Solo si se activa Sentry (pendiente #15) | — |

El usuario puede pedir que se borren sus datos (Mi perfil → Eliminar cuenta) y descargar una copia (Mi perfil → Descargar mis datos).

### Declaraciones de permisos (necesitan un video corto)

- **Ubicación en segundo plano:** la usa el chofer para que el cliente siga el envío con la app minimizada, solo mientras dura el viaje y si el chofer lo activa. Video: el chofer acepta un viaje, activa compartir en segundo plano, minimiza la app y el cliente lo ve moverse.
- **Servicio en primer plano (ubicación):** el mismo caso; se ve la notificación "Logitrak está compartiendo tu ubicación" mientras dura el viaje.

## 4. Antes de mandar a revisión

- [ ] Datos del responsable completos en los términos y la privacidad ([legal.md](../legal.md)).
- [ ] El build nuevo probado en un teléfono: cámara, mapa, GPS con la app minimizada, chat, pago y notificaciones (pendientes #13, #18 y #19).
- [ ] Mercado Pago con credenciales productivas (pendientes #1 y #6).
- [ ] Render en un plan que no se duerma (pendiente #7).
