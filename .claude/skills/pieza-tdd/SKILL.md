---
name: pieza-tdd
description: Bucle para construir una pieza de Umbral con TDD y congelación de tests (explorar, plan con parada, tests en rojo, commit del autor, implementar, verificar, revisor, informe). Úsala al empezar cualquier pieza P1–P9 de docs/plan-entrega-2.md, o cuando el autor pida «empezar la pieza X».
---

# Pieza con TDD

Fuente: sección 4 de `docs/plan-entrega-2.md`. Si esta skill y el plan se contradicen, manda el plan; y sobre los dos, `docs/producto.md`. A es el autor; C eres tú. No ejecutas git que cambie el repositorio: el autor hace ramas y commits.

## Bucle

1. **Explorar.** Lee las secciones de `docs/producto.md` de la pieza y el código existente. Saca la lista de RF/RI/RC y escenarios de la sección 21 que **entran** y los que **quedan fuera**.
2. **Plan, y parar.** Presenta:
   - ficheros por capa;
   - la lista código → test (unitario o de integración);
   - decisiones abiertas (orden 404 → 403 → 409, carreras, `ON DELETE`);
   - el contrato: rutas, códigos de estado y forma del cuerpo.

   **No escribas código ni tests hasta que el autor apruebe.** Si algo choca con `producto.md`, es una cuestión abierta: se pregunta, no se resuelve por tu cuenta.

3. **Tests en rojo.** Título con los códigos que cubre entre corchetes (`[RF-05]`) y, en los de escenario, el título exacto del escenario. Lanza `make test` y da **el motivo de fallo de cada test**. Ninguno nace en verde: los que esperan un error llevan un control positivo que demuestra que el caso feliz sí pasa. Sin reloj ni red en la lógica; nunca se llama al proveedor real de IA.
4. **Parar.** El autor revisa y congela los tests con un commit `test(<ámbito>): … (rojo)`.
5. **Implementar** hasta que `make ci-local` esté en verde. **No toques ningún test.** Si crees que uno está mal, para y plantea una disputa:
   - test y línea;
   - qué dice `docs/producto.md`;
   - qué exige el test;
   - qué propones.

   Decide el autor. Si la acepta, corriges el test, vuelves a mostrar el rojo y el autor commitea `test(...): corrige … (disputa)`.
6. **Verificar.**
   - `git diff --stat HEAD` sobre los ficheros de test debe salir vacío.
   - `make ci-local` completo.
   - Regenera el OpenAPI si cambió la API (cuando exista).
7. **Revisor.** Lanza el subagente `revisor` sobre `git diff --merge-base feature/entrega-2-jsg` y los ficheros sin seguimiento (`git status --porcelain`). Los graves se arreglan con el visto bueno del autor.
8. **Informe.** Qué has cambiado, qué has comprobado y cómo (comando y resultado) y qué no has podido comprobar. Distingue «previsto» de «verificado». Sugiere el mensaje del commit (`feat(<ámbito>): …`, en castellano) y redacta la descripción del PR: escenarios cubiertos, decisiones, lo que queda fuera y hallazgos del revisor.

## Si el CI se pone en rojo tras el push

Lee el registro con `gh run view --log-failed` (solo lectura) y arréglalo en la misma rama.

## Pieza terminada cuando

Tests en verde en CI, ningún test tocado tras el rojo (o disputa documentada), sin graves abiertos, trazabilidad sin errores, OpenAPI al día y horas anotadas por el autor.

## Lecciones

Aquí se anota, al cerrar una pieza, cada cosa que falló y la regla que evita repetirla. Una línea por lección, con la pieza y la fecha.

- P1, 2026-12-23: el revisor se lanza antes del commit, y `git diff base...` no ve lo que no está commiteado. Regla: se revisa con `git diff --merge-base` y se leen los ficheros sin seguimiento.
- P1, 2026-12-23: limitar Bash en `tools` del subagente (`Bash(git diff:*)`) no se aplicó: el revisor ejecutó tests y `tsc`. Regla: no dar por impuesta una restricción que no se ha probado con una orden que deba fallar.
- Fase 2, 2026-12-08: un test o script que lee variables del entorno (`GITHUB_STEP_SUMMARY`, `CI`, `TEST_DATABASE_URL`…) pasó en local y falló en el CI. Regla: la prueba fija esas variables ella misma, y se comprueba con la variable puesta y sin ella (por ejemplo `GITHUB_STEP_SUMMARY=/dev/null make …`) antes de dar nada por verde. «Verde en local» no es «verde en CI».
