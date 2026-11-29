# Pruebas de usabilidad del cotizador (TP5)

> Sección de la memoria de tesis: **Ingeniería de Software › Verificación y Validación (QA)**
> Continúa la [medición de calidad](medicion-de-calidad.md) (TP4). Sesiones del 21/11/2026, presenciales, con Think Aloud y consentimiento informado.

## 1. Protocolo

| Campo | Detalle |
|---|---|
| Sistema | Logitrak, cotizador de envíos (Boxy): cotización, confirmación del pedido y pago de prueba. |
| Plataforma | Aplicación Android instalada y aplicación web en el navegador (iPhone y computadora). |
| Entorno | Local, versión `3d55aee` (19/11/2026), con una cuenta de prueba y sin cobros reales. |
| Registro | Anotaciones escritas del equipo; sin grabaciones. |

| Tarea | Escenario | Criterio de éxito | Tiempo máximo |
|---|---|---|---|
| T1 | Averiguar cuánto cuesta mandar una caja de libros de 8 kg de CABA (Av. Corrientes 1500) a Rosario (Bv. Oroño 1200). | Cotización con el precio total, origen CABA, destino Rosario y 8 kg. | 5 min |
| T2 | Son dos cajas y pesan 15 kg en total: conseguir el precio correcto. | Nueva cotización con 2 bultos y 15 kg. | 4 min |
| T3 | Dejar el envío pedido y pagarlo con los datos de prueba (no se cobra). | Pago de prueba completo (tarjeta de prueba o Mercado Pago). | 3 min |

Hubo una prueba piloto con una persona independiente (fuera de las métricas): se aclaró el contexto de las tareas, se mantuvo el límite de T2 y se agregó verificar la conexión y la cuenta antes de cada sesión.

## 2. Resultados

| ID | Grupo y edad | Familiaridad | T1 · Cotizar | T2 · Modificar | T3 · Pagar | Cuestionario (1 a 5) |
|---|---|---|---|---|---|---|
| U1 | A · 22 | Alta | Directo (0:46) | Directo (0:32) | Directo (0:23) | 5,00 |
| U2 | A · 18 | Alta | Directo (0:48) | Directo (0:40) | Directo (0:31) | 5,00 |
| U3 | Adicional · 56 | Media | Con dificultad (1:02) | Directo (0:55) | Directo (0:41) | 4,00 |
| U4 | B · 54 | Media | Con dificultad (1:00) | Directo (1:01) | Con dificultad (1:08) | 3,33 |
| U5 | C · 71 | Baja | Con dificultad (1:33) | Directo (1:05) | Directo (1:45) | 2,67 |

| Indicador | T1 | T2 | T3 |
|---|---|---|---|
| Completadas | 5/5 | 5/5 | 5/5 |
| Éxitos directos | 2/5 | 5/5 | 4/5 |
| Errores | 4 | 0 | 1 |
| Solicitudes de ayuda | 3 | 0 | 1 |
| Tiempo promedio | 1:02 | 0:51 | 0:54 |

De 15 tareas: 11 éxitos directos (73,3 %), 4 con dificultad y ninguna falla. El cuestionario reducido (P1 + (6 − P2) + P3) / 3 promedió **4,00**: grupo A 5,00, B 3,33, C 2,67 y el participante adicional 4,00. Con una sola persona en los grupos B y C, las diferencias no permiten atribuir una dificultad a la edad.

## 3. Hallazgos

- **Supuestos refutados:** que conversar con Boxy sería intuitivo para todos (U4 y U5 no sabían cómo retomar después de una respuesta equivocada) y que el tamaño de los textos alcanzaba (U5 tuvo dificultades para leer Boxy y el formulario de tarjeta).
- **ISO/IEC 25010:** ingreso de direcciones y validación de la tarjeta → protección contra errores de usuario; corrección en Boxy → operabilidad; legibilidad → accesibilidad.

## 4. Backlog

| Ticket | Severidad | Evidencia | Propuesta (valor verificable) | Mantenimiento | Criterio de aceptación |
|---|---|---|---|---|---|
| US-01 · Direcciones rechazadas | Mayor | U3, T1 (1:02): dirección rechazada, un pedido de ayuda. | Indicar qué dato revisar (calle, altura o ciudad) y ofrecer hasta 3 direcciones parecidas en botones de al menos 44 × 44 px. | Correctivo | Corregir una dirección inválida sin ayuda y completar T1 en menos de 5 min. |
| US-02 · Corregir respuestas en Boxy | Mayor | U4 y U5, T1 (1:00 y 1:33). | Editar una respuesta anterior tocándola (área ≥ 44 × 44 px) y recotizar: corregir un dato en no más de 2 toques. | Perfectivo | Un usuario del grupo B o C corrige sin reiniciar Boxy y cotiza en menos de 5 min. |
| US-03 · Rechazo de la tarjeta | Mayor | U4, T3 (1:08): dígitos mal cargados, un pedido de ayuda. | Validar el número al escribirlo (Luhn) e indicar qué campo revisar en menos de 1 s, sin mostrar los dígitos. | Correctivo | Con datos de prueba incorrectos, completar T3 en menos de 3 min sin ayuda. |
| US-04 · Legibilidad de Boxy y del pago | Mayor | U5: dificultad para leer los mensajes y el formulario de tarjeta. | Texto ampliable al 200 % sin pérdida de contenido; contraste mínimo 4,5:1. | Perfectivo | Auditoría de ampliación y contraste; repetir T1 y T3 con un usuario del grupo C sin ayuda. |

**Estado.** Los cuatro tickets están implementados (28/11/2026). Falta repetir las tareas con usuarios para dar por cumplidos sus criterios de aceptación.

**US-01.** Cuando Boxy rechaza una dirección, el mensaje empieza por el dato a revisar ("Revisá la ciudad.", "Revisá la altura y la ciudad.") según los problemas que encontró (`datosARevisar` en `services/botLogistica/direcciones.ts`). Si lo que se escribió como ciudad se parece a localidades o barrios de la cobertura, `sugerirDirecciones` arma hasta 3 direcciones con la misma calle y altura (por ejemplo, "Av Santa Fe 3200, Palermmmo" ofrece "Av. Santa Fe 3200, Palermo, CABA") y solo ofrece las que Boxy acepta. Aparecen como botones de al menos 44 × 44 px arriba del campo de respuesta (`ComposerBoxy`), y tocar uno la manda como respuesta. Si no hay nada parecido en la cobertura, no se inventan sugerencias. Lo cubren `direcciones.test.ts`, `conversacion.test.ts` y `ComposerBoxy.test.tsx`. Falta repetir T1 con un usuario para dar por cumplido el criterio de aceptación.

**US-02.** Cada respuesta guardada del usuario en la charla con Boxy se puede tocar (área de al menos 44 × 44 px, con el aviso "Tocá para corregir"). El primer toque abre el campo de respuesta con el valor anterior y el título "Corregí el peso" (o el dato que sea); el segundo, después de editarlo, lo manda. Boxy lo valida igual que la primera vez y, si lo acepta, sigue en la pregunta donde estaba o, si ya había cotizado, recotiza con el dato nuevo. La cotización anterior queda en la charla marcada como reemplazada y ya no se puede confirmar. "Cancelar corrección" deja todo como estaba. Lo cubre `screens/__tests__/SolicitudEnvioScreen.test.tsx`. Falta repetir T1 con un usuario del grupo B o C para dar por cumplido el criterio de aceptación.

**US-03.** El formulario de tarjeta de `PagoScreen` valida cada campo mientras se escribe con las mismas reglas que el servidor (`helpers/tarjeta.ts`): marca un número que no empieza como Visa, Mastercard o American Express desde el segundo dígito, uno completo que no pasa Luhn, un mes fuera de 01–12, una tarjeta vencida y un código de seguridad con más dígitos de los que lleva la marca. El aviso aparece debajo del campo, con el borde en rojo, en el mismo cambio de texto, y ningún mensaje repite los dígitos. Al tocar Pagar también marca lo que falta y el aviso general dice qué campos revisar; el pago no se manda hasta que estén bien. Lo cubren `helpers/__tests__/tarjeta.test.ts` y `screens/__tests__/PagoScreen.test.tsx`. Falta repetir T3 con un usuario para dar por cumplido el criterio de aceptación.

**US-04.** La auditoría es automática y corre con el resto de las pruebas (`screens/__tests__/contraste.test.tsx`, con el código de medición en `src/__pruebas__/contraste.ts`). Renderiza la charla con Boxy (dirección rechazada con sugerencias, cotización y corrección) y el pago (métodos, tarjeta con errores, pago aprobado y QR), en el tema oscuro y en el claro, y revisa cada texto:

- **Contraste:** compara el color del texto con el fondo que tiene realmente detrás, componiendo la transparencia de cada capa, con la fórmula de WCAG 2.x, y exige 4,5:1. También mide los placeholders. Quedan afuera los controles deshabilitados, como permite WCAG. La primera corrida encontró 8 textos por debajo, todos en el tema oscuro: el botón "Confirmar y Solicitar Chofer" (blanco sobre verde, 2,5:1), las insignias de confianza alta y baja, el placeholder del campo de Boxy (3,2:1), los avisos de error de la tarjeta (3,3:1) y el ✓ del pago aprobado. Se corrigieron los colores y hoy todos pasan.
- **Ampliación al 200 %:** marca los textos que no podrían crecer porque tienen bloqueado el escalado de fuente (`allowFontScaling={false}` o `maxFontSizeMultiplier` menor que 2), están cortados en una cantidad de líneas o quedan dentro de un contenedor con alto o ancho fijo. Encontró 7 contenedores de tamaño fijo con texto adentro (el avatar "TÚ", el campo de respuesta con alto máximo, el botón volver, los íconos de método de pago, el ✓ del pago aprobado, el QR de respaldo y el ícono de los avisos), que pasaron a usar tamaños mínimos. Los íconos de la fuente de íconos quedan afuera porque tienen su propio tamaño.

La auditoría no mide el diseño dibujado en un teléfono real: marca lo que en el código impide crecer. Falta repetir T1 y T3 con un usuario del grupo C, con la letra del teléfono al máximo.

Las planillas por participante, el guion, el modelo de consentimiento y las respuestas del cuestionario están en los anexos del informe del TP5.
