# 17. Diagrama de Gantt

Cronograma real del proyecto, reconstruido a partir del historial de commits de los dos repositorios: [Logitrak-dev](https://github.com/ccchimi/Logitrak-dev) (desde el 08/06/2026) y [Logitrak](https://github.com/ccchimi/Logitrak) (desde el 15/10/2026). Las barras van del primer al último commit de cada etapa; la última sección es lo que queda hasta el final de la tesis.

```mermaid
gantt
    title Logitrak · 2026
    dateFormat YYYY-MM-DD
    axisFormat %d/%m

    section Prototipo y base
    App Expo, pantallas y navegación          :done, p1, 2026-06-08, 2026-06-11
    Boxy – motor de reglas y cotización        :done, p2, 2026-06-10, 2026-06-11
    API Express y PostgreSQL, roles           :done, p3, 2026-06-13, 2026-06-16
    Pagos (Mercado Pago, MODO) y verificación de identidad :done, p4, 2026-06-18, 1d
    Despliegue en Render y Supabase, marca    :done, p5, 2026-06-23, 2026-06-25

    section Rediseño y pagos
    Panel de cliente y admin                  :done, r1, 2026-08-04, 2026-08-27
    Pagos sin webhook, Boxy y pendientes      :done, r2, 2026-08-24, 2026-08-29

    section Calidad de Software
    TP1 a TP3 – pruebas del cotizador, CI y mantenimiento :done, q1, 2026-10-15, 2026-10-27
    TP4 – medición de calidad                  :done, q2, 2026-11-19, 1d
    TP5 y TP6 – usabilidad y conclusiones      :done, q3, 2026-11-25, 1d

    section Seminario Final
    Parcial 2 – precio en el servidor e informe técnico :done, s1, 2026-11-02, 1d
    Hitos 0.1 a 3.4 – seguridad, observabilidad, tiempo real, entrega con PIN, roles :done, s2, 2026-11-12, 2026-11-15
    Actualización de Expo SDK 54 a 58         :done, s3, 2026-11-17, 1d
    Entregables 1 a 16                        :done, s4, 2026-11-26, 2026-11-27
    Usabilidad, datos, DNI por QR y diseño móvil :done, s5, 2026-11-28, 2026-11-29
    Carga de la Web App, legales, Android y cobros :done, s6, 2026-11-29, 2026-12-03

    section Cierre
    Manual de usuario y entrega final         :active, c1, 2026-12-03, 2026-12-21
    Final de la tesis                         :milestone, c2, 2026-12-22, 0d
```

| Etapa | Desde | Hasta | Qué se hizo |
|---|---|---|---|
| Prototipo y base | 08/06/2026 | 25/06/2026 | App en Expo con las pantallas principales, Boxy como motor de reglas, API Express con PostgreSQL, pagos y despliegue en Render y Supabase |
| Rediseño y pagos | 04/08/2026 | 29/08/2026 | Paneles de cliente y admin, confirmación de pagos sin webhook, mejoras de Boxy |
| Calidad de Software | 15/10/2026 | 25/11/2026 | Pruebas del cotizador, CI, plan de mantenimiento, medición de calidad y pruebas de usabilidad (TP1 a TP6) |
| Seminario Final | 02/11/2026 | 03/12/2026 | Parcial 2, hitos de seguridad y robustez, Expo SDK 58, los 16 entregables y las mejoras de cierre |
| Cierre | 03/12/2026 | 22/12/2026 | Manual de usuario, formulario de entrega y final de la tesis |
