# Boxy en Logitrak · Informe de implementación y pruebas

22 de diciembre de 2026 · Revisión inicial `90ec2c9` · Rama local `main`

## Resultado

Antes, el chat podía interpretar una frase legible sin coincidencias como carga general. Las excepciones se aplicaban a toda la frase y la API podía calcular un precio sin pasar por el control del chat. Además, el envío reutilizaba la descripción guardada sin volver a evaluarla.

Ahora, el chat y el servidor exigen una carga identificable, separan los objetos y verifican las restricciones antes de cotizar. El cliente puede revisar y corregir la solicitud antes de pedir el precio. El servidor verifica otra vez la cotización guardada antes de crear un pedido.

**Estado de entrega.** Los cambios están en la copia local. Pasaron las pruebas de la aplicación y los controles específicos del servidor con recursos simulados. La suite completa del backend quedó sin validar. El equipo debería comprobar la integración con PostgreSQL en CI antes de fusionar.

## Cómo decide Boxy

1. Normaliza tildes, mayúsculas, puntuación y espacios. Conserva la conversación original en memoria y usa una descripción consolidada para cotizar. Reconoce variantes, expresiones compuestas, plurales y sinónimos mediante índices y mapas. La similitud reutiliza Levenshtein, contempla transposiciones adyacentes y limita la longitud y los candidatos. La corrección se confirma y se vuelve a clasificar.
2. Analiza cada parte de la frase. Busca relaciones de pertenencia, destinatario, contenido, representación y negaciones simples. Una excepción como «de peluche» solo afecta a la mención correspondiente. La cantidad de objetos es independiente de los bultos. El precio usa la categoría principal y conserva los protocolos detectados, sin acumular recargos nuevos.
3. Distingue seis respuestas. Lo permitido avanza. Lo ambiguo recibe una pregunta. Una interpretación probable necesita confirmación. Lo restringido exige condiciones compatibles. Lo prohibido queda bloqueado. Lo que requiere revisión se deriva al soporte existente. Tras tres intentos de aclaración se ofrece soporte o una descripción nueva.
4. Contrasta peso, cantidad de paquetes, dimensiones y volumen con la descripción. Los rangos orientativos disparan preguntas. Se puede corregir el dato o precisar el producto. Los límites operativos proceden de `CONFIG_OPERATIVA` y `FLOTA`. Se conservan los precios, los porcentajes de las categorías, la fórmula y el redondeo. El cambio de categoría de una descripción mal identificada puede modificar su cotización.
5. Usa indicadores heurísticos de lenguaje, clasificación, direcciones, datos físicos y cálculo. El mínimo limita el puntaje mostrado sobre 100. Las reglas obligatorias se comprueban antes del puntaje. Los índices no tienen calibración estadística.
6. Reutiliza el análisis de localidades, barrios, alias y sugerencias. Pide calle y altura, distingue calles numeradas, usa barrios como pistas y evita retiro y destino iguales. Mantiene la consulta de distancia existente después de las validaciones locales.
7. La edición táctil permite revisar el valor actual y cancelar. La corrección invalida la tarjeta anterior y exige confirmar el resumen para volver a guardar el precio. El formulario conserva lo demás mientras la pantalla siga activa. Se mantienen la cola de Enter, el teclado, el desplazamiento, los temas y el movimiento reducido. Cancelar limpia solo el borrador. No se modifican pedidos existentes ni se guarda una conversación nueva en disco.

## Políticas, contratos y límites

- La sección 8 de `frontend/src/constants/legal.ts` excluye las mercancías peligrosas aunque el catálogo tenga un camión con esa capacidad. Una referencia a pintura, medicamentos, sustancias químicas o productos biológicos sin autorización verificable se deriva a soporte. No se habilitaron permisos ficticios. La revisión es una consulta al canal existente, sin autorización automática.
- Se exige un vehículo compatible cuando corresponde frío. El motor consulta las capacidades definidas y las rutas contrastan la unidad con la tabla de vehículos usando el criterio de asignaciones. Esto no garantiza disponibilidad de un chofer, una temperatura exacta ni la certificación de un protocolo sanitario. Los productos con exigencias incompatibles requieren separación o revisión.
- Se mantienen las rutas, el formato de errores y los permisos. `POST /api/cotizaciones` admite los campos opcionales del esquema anterior, pero si falta contenido identificable devuelve 422. Se conserva un bulto por defecto cuando el cliente omite la cantidad. Se rechazan cantidades inválidas, medidas no positivas y textos que no caben en las columnas. La descripción admite hasta 300 caracteres y cada dirección hasta 200. Ya no se recorta una parte de la mercancía.
- `POST /api/envios` bloquea la fila durante la transacción, verifica vigencia y titularidad, respeta la devolución de un pedido existente y revalida la carga antes de escribir. Una cotización antigua incompatible o sin información suficiente necesita una nueva cotización. El precio vigente almacenado se conserva. Una solicitud repetida con el mismo código y otros datos no recupera silenciosamente otro cálculo.
- Es un sistema de reglas. Puede pedir aclaraciones innecesarias o interpretar mal vocabulario nuevo, negaciones anidadas, cantidades implícitas y combinaciones de productos. No comprueba el contenido físico, no verifica documentos sanitarios y no determina si una pieza cabe por la puerta de un vehículo. Sin las tres medidas no hay peso volumétrico. Los rangos orientativos cubren familias seleccionadas y necesitan ajuste con criterios del equipo.
- No se agregaron APIs, modelos, gastos de inferencia, telemetría, dependencias ni almacenamiento de conversaciones. Se usaron datos sintéticos. No hubo operaciones en producción, migraciones, cobros, envíos reales, commits ni pushes.

## Comparación comprobada

La columna anterior se obtuvo ejecutando el intérprete local original antes de modificarlo. «Aceptaba» significa que el chat dejaba avanzar en la descripción.

| Mensaje | Antes | Ahora | Motivo | Prueba |
| --- | --- | --- | --- | --- |
| Una ballena | Aceptaba | Prohíbe | Animal vivo | Pasó |
| Pez | Aceptaba | Prohíbe | Singular reconocido | Pasó |
| Una pecera con peces | Rechazaba | Prohíbe | Hay animales vivos | Pasó |
| Una ballena de peluche | Aceptaba | Permite | Juguete | Pasó |
| Un peruano | Aceptaba | Prohíbe | Traslado de una persona | Pasó |
| Café peruano | Aceptaba | Permite | Origen del producto | Pasó |
| Una camiseta argentina | Aceptaba | Permite | Característica de la prenda | Pasó |
| Una persona y ropa de bebé | Aceptaba | Prohíbe | La persona es un elemento distinto | Pasó |
| Comida para perro | Aceptaba | Permite | Finalidad del producto | Pasó |
| Un perro y comida para perro | Aceptaba | Prohíbe | El animal va incluido | Pasó |
| Un arma de juguete y un perro | Aceptaba | Prohíbe | La excepción del juguete no cubre al animal | Pasó |
| Una cosa | Aceptaba | Aclara | Descripción insuficiente | Pasó |
| Una caja o un regalo, por separado | Aceptaba | Aclara | Falta contenido | Pasó |
| Una lámpara | Aceptaba | Aclara | Consulta sobre vidrio | Pasó |
| Una valena | Aceptaba | Confirma | Sugiere ballena y la bloquea si se confirma | Pasó |
| Eladera | Aceptaba | Confirma | Sugiere heladera | Pasó |
| Una bicileta | Aceptaba | Confirma | Sugiere bicicleta | Pasó |
| Solventes inflamables | Aceptaba | Prohíbe | Sección 8 | Pasó |
| Un medicamento | Aceptaba | Revisión | Faltan condiciones y autorización comprobables | Pasó |
| Una computadora y dos monitores | Aceptaba | Permite | Distingue los artículos y cantidades | Pasó |

## Verificaciones

| Control | Resultado |
| --- | --- |
| TypeScript del frontend | Pasó con `npm run typecheck` |
| Suite completa del frontend | 984 aprobadas, 0 fallidas. 72 suites y 8 instantáneas. Incluye conversación, pantallas, accesibilidad, contraste, tarifas y rendimiento |
| Cobertura obligatoria del cotizador | 97,99 % de sentencias, 93,29 % de ramas, 99,12 % de funciones y 98,66 % de líneas. Mide los cuatro archivos definidos en Jest |
| Cobertura informativa de toda la app | 58,16 % de sentencias, 59,61 % de ramas, 51,20 % de funciones y 60,06 % de líneas. Se ejecutó la misma suite y se contabilizó una sola vez |
| ESLint del frontend | 224 hallazgos frente a 237 iniciales. El lint estricto sigue fallando. `lint:tope` pasó con el límite original de 237 |
| ESLint del backend | 52 hallazgos, igual que al inicio. `lint:tope` pasó con el límite de 52 en una copia temporal con ESLint, SonarJS, globals y @eslint/js de las mismas versiones que el lockfile. Faltaba ESLint en la instalación del servidor |
| Servidor, pruebas específicas | 41 de motor y contrato más 9 de rutas, 50 aprobadas y 0 fallidas. Las rutas ejecutaron los controladores de Express con consultas simuladas y un sustituto temporal que impide enviar notificaciones. No hubo conexión a una base ni tráfico de pago |
| Paridad de motores | 258 entradas sintéticas, 120 cotizables con el peso y los bultos fijados y 138 observadas o rechazadas. Coincidieron problemas o categoría, vehículo, peso facturable, precio, desglose e indicadores |
| Suite completa del servidor | Node informó 223 resultados, 155 aprobados, 45 fallidos y 23 cancelados. Incluye errores de carga de archivos. Cobertura parcial de 84,93 % en líneas, 89,04 % en ramas y 79,47 % en funciones. No alcanza 85 % de líneas ni 80 % de funciones |
| Git y generación | `git diff --check` limpio. El generador de esbuild reprodujo el archivo byte por byte. Sin cambios en manifiestos, lockfiles, umbrales ni workflows. Se compararon comentarios manuales conservando los originales |

Los resultados de las pruebas específicas y generales se superponen. No deben sumarse. La suite del servidor se volvió a ejecutar con un límite de 12 segundos por prueba porque tres grupos que abren un servidor HTTP no podían escuchar en un puerto local. Faltan `supertest` y `expo-server-sdk`, y la instalación local también carece de `pdfkit`. El registro de npm no se pudo resolver y la caché estaba incompleta. No había PostgreSQL descartable ni Docker. No se ejecutaron las integraciones reales, las migraciones, las pruebas de carga, una ejecución remota de Actions ni pruebas en dispositivos físicos. Se revisó `.github/workflows/ci.yml`. El entorno local usa Node 24 y la CI configura Node 22.

## Guion de prueba manual

Para las pruebas en la pantalla de solicitud, usá un entorno de pruebas con datos ficticios. **Confirmar y cotizar** guarda una cotización. **Confirmar y Solicitar Chofer** crea un pedido y queda fuera de este guion.

1. Escribí «Quiero mandar tres cajas de ropa de 5 kg cada una desde Palermo hasta Caballito». Confirmá los 15 kg. Indicá «Santa Fe 3200, Palermo» y «Rivadavia 5000, Caballito». Debería pedir las medidas. Probá «En realidad son cuatro cajas» y verificá que proponga 20 kg y espere confirmación.
2. Probá «tres cajas de ropa de 5 kg» y luego «tres cajas de ropa de 5 kg en total». En el primer caso debe consultar por el peso. En el segundo conserva los 5 kg totales.
3. Al llegar a la carga, probá «un peruano», «una ballena», «un perro y comida para perro» y después «una ballena de peluche». Solo el último permite avanzar. Con «una valena», confirmá la corrección y comprobá que el animal siga excluido.
4. Escribí «una caja», luego «libros». Para una prueba distinta usá «una lámpara» y elegí «Con vidrio». Probá también «comida», «Refrigerado» y «Mostrar resumen». Buscá los requisitos de frío.
5. Probá «una eladera», confirmá y escribí «2 kg». Elegí el modelo portátil o corregí el peso. Probá un sofá de 20 kg y tres lados de 10 cm. Verificá que no aparezca una cotización mientras haya una incoherencia.
6. Probá «Me equivoqué en la dirección de retiro», «Cambiar destino», «No pesa 10, pesa 15 kilos», «Cambiar medidas», «Quiero volver atrás» y «Mostrar resumen». Tocá una respuesta, cancelá la edición y repetí confirmando otro valor. Revisá que se conserve el resto.
7. Pedí «Necesito ayuda», «¿Qué cosas no puedo mandar?» y «¿Tienen cadena de frío?». Probá tres respuestas insuficientes y «Hablar con soporte». «Cancelar pedido» limpia la conversación sin cancelar una orden registrada.
8. Solo con una API de prueba, confirmá el resumen dos veces rápidamente. Esperá una única cotización. Editá el peso y comprobá que la tarjeta anterior deje de admitir la solicitud de chofer y que se solicite una nueva confirmación.


## Propuesta de commits e inventario

Se proponen seis commits. No se creó ninguno. Se reconstruyó una copia temporal de la revisión inicial y se superpusieron los grupos en orden. En cada paso de código se ejecutaron los controles correspondientes y se verificó que `npm run generar:cotizador` reprodujera el archivo de ese paso byte por byte. En GitHub Desktop, seleccioná en cada paso solo los archivos indicados y usá el título del grupo como resumen.

También se comprobó cada grupo con sus requisitos mínimos. Se probaron 1 y 2 por separado sobre la base, luego 1 + 3 y 1 + 3 + 5 sin los cambios de rutas ni de datos de integración. Para el grupo 4 la secuencia mínima coincide con la acumulada del 1 al 4. Estos controles pasaron con las limitaciones de entorno indicadas arriba. El inventario del grupo 6 coincide con los 48 archivos informados por Git, incluidos 27 del frontend y 20 del backend.

### 1. Incorporar el catálogo y el análisis local de mensajes

Agrega familias de productos, restricciones, extracción de datos e intenciones con sus pruebas. Se puede aplicar sobre la base original. Pasaron TypeScript y 99 pruebas dirigidas del frontend.

**Frontend**

- `frontend/src/services/botLogistica/__tests__/lenguaje.test.ts` (nuevo)
- `frontend/src/services/botLogistica/catalogoMercancias.ts` (nuevo)
- `frontend/src/services/botLogistica/extraccionDatos.ts` (nuevo)
- `frontend/src/services/botLogistica/intenciones.ts` (nuevo)
- `frontend/src/services/botLogistica/restricciones.ts` (nuevo)

### 2. Completar las descripciones de carga en los datos de prueba

Incorpora una mercancía identificable a las solicitudes sintéticas existentes. Se puede aplicar sobre la base original. En la secuencia acumulada pasaron 16 pruebas del servidor y el control de lint con tope. Los escenarios que necesitan PostgreSQL siguen pendientes.

**Backend**

- `backend/scripts/prueba-carga.mjs` (modificado) — Envía una descripción sintética válida para que el escenario siga midiendo cotizaciones exitosas.
- `backend/src/integracion/eliminacion.test.js` (modificado) — Completa la descripción sintética para que el flujo de eliminacion llegue al comportamiento que se quiere comprobar.
- `backend/src/integracion/entorno.js` (modificado) — Proporciona una carga predeterminada para los envíos de integración que no especifican una.
- `backend/src/integracion/entrega.test.js` (modificado) — Completa la descripción sintética para que el flujo de entrega llegue al comportamiento que se quiere comprobar.
- `backend/src/integracion/impagos.test.js` (modificado) — Completa la descripción sintética para que el flujo de impagos llegue al comportamiento que se quiere comprobar.
- `backend/src/integracion/outbox.test.js` (modificado) — Completa la descripción sintética para que el flujo de outbox llegue al comportamiento que se quiere comprobar.
- `backend/src/integracion/push.test.js` (modificado) — Completa la descripción sintética para que el flujo de push llegue al comportamiento que se quiere comprobar.
- `backend/src/integracion/roles.test.js` (modificado) — Completa la descripción sintética para que el flujo de roles llegue al comportamiento que se quiere comprobar.
- `backend/src/integracion/trabajos.test.js` (modificado) — Completa la descripción sintética para que el flujo de trabajos llegue al comportamiento que se quiere comprobar.
- `backend/src/integracion/ubicacion.test.js` (modificado) — Completa la descripción sintética para que el flujo de ubicacion llegue al comportamiento que se quiere comprobar.
- `backend/src/integracion/valoraciones.test.js` (modificado) — Completa la descripción sintética para que el flujo de valoraciones llegue al comportamiento que se quiere comprobar.

### 3. Compartir la validación de mercancías y coherencia con el cotizador del servidor

Integra la clasificación y los controles físicos en el cálculo local y en la versión del servidor. Requiere el primer grupo. Mantener el adaptador, el generado y las pruebas junto con el código fuente. Pasaron TypeScript, 407 pruebas dirigidas del frontend y 41 del servidor.

**Frontend**

- `frontend/src/services/botLogistica/__tests__/__snapshots__/caracterizacion.test.ts.snap` (modificado)
- `frontend/src/services/botLogistica/__tests__/caracterizacion.test.ts` (modificado)
- `frontend/src/services/botLogistica/__tests__/mercancias.test.ts` (nuevo)
- `frontend/src/services/botLogistica/__tests__/tarifas.test.ts` (modificado)
- `frontend/src/services/botLogistica/cargas.ts` (modificado)
- `frontend/src/services/botLogistica/coherencia.ts` (nuevo)
- `frontend/src/services/botLogistica/conversacion.ts` (modificado)
- `frontend/src/services/botLogistica/direcciones.ts` (modificado)
- `frontend/src/services/botLogistica/index.ts` (modificado)
- `frontend/src/services/botLogistica/tarifas.ts` (modificado)
- `frontend/src/services/botLogistica/types.ts` (modificado)

**Backend**

- `backend/src/integracion/rutas-choferes.test.js` (modificado) — Comprueba el rechazo de solventes inflamables y conserva el caso de capacidad exclusiva del camión con un escritorio.
- `backend/src/servicios/cotizador/cotizador.generado.js` (modificado) — Incluye el motor compartido en la salida de esbuild que usa el servidor.
- `backend/src/servicios/cotizador/cotizador.test.js` (modificado) — Adapta los casos previos a la clasificación y a la exigencia de una carga identificable.
- `backend/src/servicios/cotizador/index.js` (modificado) — Conserva los datos de entrada, incluidas las medidas inválidas, para que el motor pueda rechazarlos sin recortes.
- `backend/src/servicios/cotizador/validacion.test.js` (nuevo) — Comprueba las decisiones del motor y el contrato del adaptador.

### 4. Revalidar la carga y la compatibilidad del vehículo al cotizar y crear envíos

Controla las solicitudes directas y las cotizaciones guardadas antes de escribir en la base. Requiere el motor del grupo 3 y los datos del grupo 2 para las integraciones. Pasaron 41 pruebas del motor y 9 de rutas con consultas simuladas, además del lint con tope.

**Backend**

- `backend/src/rutas/cotizaciones.js` (modificado) — Rechaza cargas y vehículos incompatibles antes de guardar un precio y comprueba las solicitudes repetidas.
- `backend/src/rutas/envios/alta.js` (modificado) — Revalida la cotización dentro de la transacción antes de crear un envío y respeta los reintentos.
- `backend/src/rutas/validacionCarga.test.js` (nuevo) — Prueba los controladores de ambas rutas con consultas simuladas y verifica que los rechazos impidan escrituras.
- `backend/src/servicios/envios/compatibilidad.js` (modificado) — Reutiliza la condición de compatibilidad de la flota para consultar la unidad seleccionada.

### 5. Permitir aclaraciones, correcciones y confirmación del resumen en Boxy

Conserva las respuestas previas y vuelve a pedir confirmación tras editar un dato. Requiere el motor del grupo 3. Conviene integrar después del control del servidor. Pasaron TypeScript, 420 pruebas dirigidas del frontend y 9 de rutas simuladas. Se ejecutó después la suite completa de la aplicación.

**Frontend**

- `frontend/src/components/boxy/ComposerBoxy.tsx` (modificado)
- `frontend/src/components/boxy/MensajeChat.tsx` (modificado)
- `frontend/src/components/boxy/TarjetaCotizacion.tsx` (modificado)
- `frontend/src/helpers/__tests__/dialogoBoxy.test.ts` (nuevo)
- `frontend/src/helpers/dialogoBoxy.ts` (nuevo)
- `frontend/src/hooks/useEscrituraBoxy.ts` (modificado)
- `frontend/src/screens/SolicitudEnvioScreen.tsx` (modificado)
- `frontend/src/screens/__tests__/SolicitudEnvioScreen.test.tsx` (modificado)
- `frontend/src/screens/__tests__/contraste.test.tsx` (modificado)
- `frontend/src/services/__tests__/solicitudEnvioService.test.ts` (modificado)
- `frontend/src/services/solicitudEnvioService.ts` (modificado)

### 6. Documentar los cambios de Boxy y las pruebas de aceptación

Documenta el resultado conjunto. La comprobación consiste en contrastar este inventario con los cambios de Git.

**Documentación**

- `docs/qa/informe-boxy.md` (nuevo)
