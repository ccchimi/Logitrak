# Pruebas de carga y concurrencia (RNF06)

RNF06 pide que la plataforma soporte muchos usuarios a la vez sin pasar los 3 s de RNF02. Esta es la primera medición, hecha el 03/12/2026.

## Cómo se midió

- **Script:** `backend/scripts/prueba-carga.mjs`, sin dependencias. Solo corre contra una API local, salvo que se lo pida explícitamente (`PERMITIR_CARGA_REMOTA=1`).
- **Entorno:** la API local (`node src/index.js`) contra un PostgreSQL 17 en Docker, sin ninguna credencial real (Mercado Pago, Supabase, Google y Sentry vacíos). Computadora de 12 núcleos.
- **Escenarios:** para N usuarios, cada uno con un envío:
  1. **Inicio:** durante 20 s, todos repiten lo que hace la app al abrir la pantalla de inicio (perfil y lista de envíos).
  2. **Ingreso:** los N inician sesión al mismo tiempo. Verificar la contraseña (bcrypt) es lo más caro por CPU.
  3. **Cotización:** los N cotizan al mismo tiempo.

## Resultados

| Escenario | 50 usuarios: p95 | 200 usuarios: p95 | ¿Cumple 3 s? |
|---|---|---|---|
| Inicio (unos 2.500 pedidos por segundo, sin errores) | 43 ms | 165 ms | Sí |
| Cotización | 36 ms | 153 ms | Sí |
| Ingreso, **antes** | 2.798 ms | **11.202 ms** | No con 200 |
| Ingreso, **después** del arreglo | 709 ms | 2.764 ms | Sí |

**Lo que encontró:** `bcryptjs` reparte el cálculo de todas las contraseñas a la vez, así que con 200 ingresos simultáneos **todos** esperaban 11 s, y ninguno terminaba antes que el resto. Ahora el cálculo va a un grupo de hilos (`backend/src/servicios/contrasenas.js`, con `worker_threads` y sin dependencias nuevas), que atiende por orden de llegada, usa los núcleos disponibles y no frena al resto de la API.

## Límite importante: Render Free

Estos números son de una computadora de 12 núcleos. El plan gratuito de Render tiene **0,1 CPU**: cada verificación de contraseña tarda unas 10 veces más y no hay núcleos para repartir. En ese plan, unos 5 ingresos simultáneos ya pueden acercarse a los 3 s. Para operar con usuarios reales conviene, como mínimo, el plan Starter de Render (0,5 CPU) y repetir esta medición contra un staging con el mismo plan (`PERMITIR_CARGA_REMOTA=1 node scripts/prueba-carga.mjs https://staging… 50 30`).

## Cómo repetirla

```
cd backend
# API local con una base de prueba (ver README del backend), en el puerto 4100
node scripts/prueba-carga.mjs http://localhost:4100 50 30
```
