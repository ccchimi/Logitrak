# Términos, privacidad y botón de arrepentimiento

Qué tiene la app para operar con usuarios reales en Argentina y qué falta completar **antes del lanzamiento del 15/12/2026**. Este documento describe lo implementado; no es asesoramiento legal.

## Qué hay

| Requisito | Dónde está | Cómo funciona |
|---|---|---|
| **Términos y condiciones** | `frontend/src/constants/legal.ts`, pantalla `DocumentoLegalScreen` | Se abren desde el pie de la portada, desde el registro y con el link `https://ccchimi.github.io/Logitrak/?pagina=terminos`. |
| **Política de privacidad** (Ley 25.326) | Mismo archivo y pantalla | Describe lo que hace el sistema según la [política de datos](politica-de-datos.md): qué datos, quién los ve, plazos, proveedores y derechos. Incluye el texto sobre la Agencia de Acceso a la Información Pública. Link para Play Store: `https://ccchimi.github.io/Logitrak/?pagina=privacidad`. |
| **Aceptación al registrarse** | `RegistroScreen` + `POST /api/auth/registro` | La casilla es obligatoria y la API rechaza el alta sin `aceptaTerminos: true`. Se guarda qué versión aceptó cada persona y cuándo (`usuarios.terminos_version`, `terminos_aceptados_en`). |
| **Botón de arrepentimiento** (Resolución 424/2020 de la Secretaría de Comercio Interior) | Pie de la portada, pantalla `ArrepentimientoScreen`, `POST /api/arrepentimientos` | Se pide sin iniciar sesión y da un código (`ARR-2026-000001`) en el momento. Si trae el código de un envío, también abre una consulta de soporte escalada para el cliente de ese envío. |
| **Pedidos de arrepentimiento en el panel** | `components/admin/ArrepentimientosPendientes.tsx`, `GET /api/arrepentimientos` | El equipo con permiso `soporte.atender` los ve en el panel y los marca como atendidos después de devolver el importe. |
| **Enlace a la Ventanilla Única Federal de reclamos** | Pie de la portada y final de los términos | "Defensa de las y los consumidores. Para reclamos ingrese aquí", al formulario oficial. |

La versión de los documentos es `VERSION_LEGAL` (hoy `2026-12-15`). Si se cambia el texto, hay que subirla. Las cuentas que ya existen no aceptaron ninguna versión (`terminos_version` vacío): hoy son cuentas del equipo y de prueba.

## Qué falta antes de lanzar

1. **Completar los datos del responsable** en `RESPONSABLE` (`frontend/src/constants/legal.ts`): razón social, CUIT, domicilio legal y email de contacto. Hoy dicen "[… a completar]" y así se ven en la app.
2. **Revisión de un asesor legal** de los dos textos. En particular, son decisiones del negocio que el texto toma como propuesta:
   - el plazo de 72 horas para reclamar por daños o pérdidas;
   - qué se devuelve si el arrepentimiento llega con el envío ya retirado o entregado;
   - cómo se describe la relación con los choferes (la forma de pago todavía no está definida, pendiente #22);
   - la lista de lo que no se puede enviar.
3. **Inscribir la base de datos** en el Registro Nacional de Bases de Datos de la Agencia de Acceso a la Información Pública (Ley 25.326, artículo 21).
4. **Facturación electrónica** (ARCA): cómo se emiten las facturas de cada envío. No está en la app.

## Pruebas

- Backend: `src/integracion/arrepentimiento.test.js` (pedido sin sesión, consulta para el cliente del envío, validaciones, permisos del equipo) y `rutas-auth.test.js` (el registro guarda la versión aceptada y rechaza el alta sin aceptar).
- App: `RegistroScreen.test.tsx`, `ArrepentimientoScreen.test.tsx` y `helpers/__tests__/paginasPublicas.test.ts`.
