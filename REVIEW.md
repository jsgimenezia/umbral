# Criterios de revisión

Los lee el subagente `revisor` (`.claude/agents/revisor.md`) al cerrar cada pieza. La fuente de verdad del producto es `docs/producto.md`; las reglas de base de datos, `docs/convenciones-bd.md`.

## Graves (bloquean el cierre de la pieza)

- **Contradice `docs/producto.md`.** Comportamiento, código de estado, estado o regla distintos de los del documento, o una decisión inventada que el documento deja como cuestión abierta.
- **Rompe el aislamiento entre equipos.** Un repositorio o consulta que lee o escribe datos de equipo sin recibir el contexto de equipo, o que lo toma del cuerpo o de la URL en vez de la sesión. Un recurso ajeno, o propio pero no visible, que no responde siempre 404 (RF-24).
- **Transición de estado no atómica (RF-36).** Una transición que no sea un `UPDATE … WHERE estado = :origen` dentro de una transacción que inserta su fila en `TRANSICION` (y en `DECISION` si procede), o que registra algo cuando no afectó a ninguna fila.
- **Filtra datos.** Respuestas, registros o errores con contraseñas, hashes, tokens, claves o datos de otro equipo; claves o datos reales en el código o en los tests.
- **Contrato desfasado.** Rutas, códigos o cuerpos que no coinciden con el contrato aprobado en el plan de la pieza o con el OpenAPI generado.
- **Tabla de historial modificada.** Un `UPDATE` o `DELETE` desde el código sobre una tabla de historial (`docs/convenciones-bd.md`, sección 5).
- **Test tocado tras el commit en rojo** sin una disputa aceptada (`git log` sobre los ficheros de test).

## Sugerencias (como mucho 5)

Solo lo que cambiaría una decisión del autor: un caso límite sin test, una carrera posible, una restricción de base de datos que falta. Nada de estilo, nombres ni formato.

## Formato de la respuesta

- Primera línea: `Sin graves.` o `N graves.`
- Cada hallazgo: `fichero:línea — qué pasa — requisito afectado — cómo reproducirlo o qué lo arregla`. Sin línea citada, no se cuenta.
- Después, las sugerencias numeradas.
