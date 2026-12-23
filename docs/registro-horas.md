# Registro de horas — Entrega 2

Horas reales por pieza frente a lo estimado en `docs/plan-entrega-2.md`. Se anota al cerrar cada
pieza. Sirve para los puntos de control del plan: si la desviación acumulada supera el 30 %, se
replanifica (regla de la sección 15 de `docs/producto.md`).

**Dos cuentas distintas:**

- **Producto:** cuenta para las ~11 h de la Entrega 2 (~13,4 h pieza a pieza tras el recorte de la versión 1.10 de `producto.md`, más el margen del núcleo).
- **Entorno:** entorno de trabajo y CI; va fuera de las 30 h del proyecto (decisión del autor).

**Referencia:** la Entrega 1 llevó ~8 h reales frente a 9 previstas (−11 %).

## Registro

| Fecha | Pieza | Cuenta | Estimado (h) | Real (h) | Desviación | Nota |
|---|---|---|---|---|---|---|
| 2026-12-08 | Fases 0 y 1: repositorio y esqueleto del monorepo | Entorno | 2,25 | 0,5 | −78 % | Commits en `feature/entrega-2-jsg` y `chore/entorno` |
| 2026-12-08 | Fase 2: guardarraíles y CI (2.1–2.3) | Entorno | 2,75 | 0,5 | −82 % | Horas dedicadas por el autor. Escritura de los ficheros por el agente. Control negativo del CI hecho en rama desechable (rojo por `expected 1 to be 2`). Pendiente: el merge del PR |
| 2026-12-11 | Alineación README↔documento y Mantenimiento (2.7) | Entorno | 1 | 0,2 | −80 % | Unos 10 minutos del autor |
| 2026-12-23 | P1. Motor de reglas y catálogo (BE-1, parte 1) | Producto | 1,5 | 0,5 | −67 % | De 12:20 a 12:50, hasta el merge del PR 3 con el CI en verde. 71 tests unitarios. Revisor sin graves |

## Pendiente (estimado del plan)

| Pieza | Cuenta | Estimado (h) |
|---|---|---|
| Trazabilidad (2.5) y deriva del OpenAPI (2.6) | Entorno | 2 |
| P2. Modelo de datos (BD-1) | Producto | 1,1 |
| P3. Cuentas, equipos y sesión (sin invitaciones ni límite de intentos) | Producto | 1 |
| P4b. Rebanada vertical (adelantada) | Producto | 1 |
| P4. Peticiones y versiones (BE-1) | Producto | 1,25 |
| P5. Estados y revisión (sin plazo de 7 días) | Producto | 1,25 |
| P6. Compositor y exportación (H5, con OpenSpec) | Producto | 0,75 + 0,75–1 |
| P7. Frontend (FE-1) | Producto | 3 |
| P8. Integración | Producto | 1,5 |
| P9. IA con proveedor simulado | Producto | 1 |
| Cierre de la Entrega 2 | Producto | 1,5 |

## Totales

| Cuenta | Estimado (h) | Real hasta hoy (h) |
|---|---|---|
| Entorno | ~8 | 1,2 |
| Producto | ~13,4 (+0,75–1 del experimento de OpenSpec) + 1,5 de cierre | 0,5 |
