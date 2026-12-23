# Plan de la Entrega 2 — Umbral

> **Versión:** 1.1 · **Fecha:** 11 de diciembre de 2026 · **Fecha objetivo:** lunes 19 de enero de 2027 (entrega: viernes 22 de enero)
>
> Plan de trabajo para construir la oleada 1 de `docs/producto.md` (sección 22). No cambia ningún requisito: si este plan y `docs/producto.md` se contradicen, manda `docs/producto.md`. Las horas son estimaciones sin medir; las reales se anotan en `docs/registro-horas.md` al cerrar cada pieza. **Versión 1.1:** incorpora el feedback de la Entrega 1 (luz amarilla): recorte de cuentas (`producto.md` 1.10: fuera invitaciones, límite de intentos con `X-Forwarded-For` y autoaprobación por plazo, que pasan al roadmap con su especificación en 20.1) y el recorrido de punta a punta adelantado.

**Roles.** **A** es el autor: aprueba, revisa y ejecuta todo el git. **C** es el agente de código (Claude Code): explora, propone, escribe código y tests, verifica e informa. C no ejecuta git que cambie el repositorio.

## 0. Marco

| | |
|---|---|
| Objetivo | Flujo principal operativo con frontend, backend y base de datos conectados (oleada 1), en la rama `feature/entrega-2-jsg` |
| Rama base | `feature/entrega-1-jsg` |
| Horas de producto | ~11 h (sección 15; la estimación pieza a pieza queda en ~13,4 h tras el recorte de la 1.10), más el margen de hasta 10 h reservado al núcleo (motor, estados, aislamiento, versiones y exportación) |
| Horas de entorno y CI | Fuera de las 30 h: ~8 h en total |
| Calibración | Entrega 1: 8 h reales frente a 9 previstas (−11 %, dentro del 30 %). No se reajustan las estimaciones |
| Fuente de verdad | `docs/producto.md` (congelado). Lo que falte se marca como cuestión abierta y lo decide A; se documenta como excepción en su historial |

**Aviso de horas.** La estimación pieza a pieza del producto sumaba unas 15 h; tras el recorte de cuentas de la versión 1.10 suma **unas 13,4 h**, no 11. La diferencia cabe en el margen del núcleo, pero el plan tiene tres puntos de control con horas reales y aplica el orden de recorte de la sección 15 si hace falta.

### Decisiones de trabajo tomadas

| Tema | Decisión |
|---|---|
| Runner de tests | Vitest 5 (backend desde la Fase 1; frontend cuando lleguen sus tests, en P7). Proyectos `unit` (en paralelo) e `integration` (un fichero cada vez). **Resuelto en la Fase 1:** no hace falta SWC; el CLI de NestJS 12 ya genera Vitest y Vite 8 conserva los metadatos de los decoradores (comprobado con un test que resuelve una dependencia por inyección) |
| Lint | oxlint en los tres paquetes, con `--deny-warnings` (sin esa opción sale con 0 aunque haya avisos: comprobado con un control negativo). Sustituye a ESLint porque es lo que traen los generadores oficiales de NestJS 12 y de Vite |
| Comandos destructivos | Vetados al agente (`prisma migrate reset`, `prisma db push --force-reset`, `docker compose down -v`, `DROP`/`TRUNCATE` a mano). Único atajo permitido: `make db-test-reset`, con la URL de la base de pruebas fija |
| Congelación de tests | A hace un commit solo con los tests en rojo; después, `git diff --stat HEAD` sobre los ficheros de test debe salir vacío. El `pre-commit` avisa (sin bloquear) si se modifica un test ya commiteado |
| Secretos | Comprobación en `pre-commit` y en CI con el mismo script |
| Revisor con IA | Subagente local con `REVIEW.md` al cerrar cada pieza. En CI, solo en la entrega final si sobran horas |
| Trazabilidad | Códigos RF/RI/RC en el título de los tests y título exacto del escenario en los tests Given/When/Then. El script falla con códigos o títulos inexistentes y solo informa de lo no cubierto |
| Proxy de entrada | Caddy |
| OpenSpec | No se usa en el MVP; solo en H5 (P6) como experimento. Se reconsidera después del MVP ([ADR 0001](adr/0001-openspec-solo-como-experimento-en-h5.md)) |

## 1. Fase 0 — Preparar el repositorio (~0,75 h, entorno)

1. **(A) `.gitignore`** antes de instalar nada: añadir `node_modules/`, `dist/`, `coverage/`, `.env.*` (con `!.env.example`), `playwright-report/` y `test-results/`.
2. **(A) Rama de la entrega y spike** (la sección 15 fusiona `spike/medicion-ia` con la rama de la Entrega 2). Comprobar antes del commit que `scripts/spike/node_modules` no entra.
   ```bash
   git switch -c feature/entrega-2-jsg feature/entrega-1-jsg
   ```
   ```bash
   git merge spike/medicion-ia
   ```
3. **(C, con aprobación de A) Harness:**
   - `CLAUDE.md` para la fase de implementación, con reglas y punteros, sin inventarios: fuente de verdad, comandos vía `make help`, proceso de cada pieza en la skill `pieza-tdd`, git solo de lectura, datos ficticios, clave de IA solo por entorno y nunca en tests, «previsto» frente a «verificado», informe al terminar.
   - `docs/convenciones-bd.md` (fuente única, importada con `@`): `CHECK` en `estado` escrito en el SQL de la migración (`--create-only` y edición), `ON DELETE` explícito con su porqué, `equipo_id NOT NULL` en todo dato de equipo, restricciones únicas que sostienen la concurrencia (versión por petición, código de invitación, una membresía por usuario), transiciones como `UPDATE … WHERE estado = :origen` dentro de una transacción, migraciones aplicadas que no se editan, base de pruebas que solo se reinicia con `make db-test-reset`.
   - `.claude/settings.json`: `permissions.deny` para `git add/commit/push/switch/checkout/reset/restore/stash/rebase/merge/tag`, `gh pr create/merge`, `prisma migrate reset`, `db push --force-reset`, `docker compose down -v`/`--volumes` y la lectura de `.env`; `env.CLAUDE_BASH_MAINTAIN_PROJECT_WORKING_DIR=1`; se conserva el hook de registro de prompts.
4. **(A + C) Verificar el veto:** C intenta `git add --dry-run .` (no cambia nada) y debe salir denegado; después `bash -c "git add --dry-run ."`. Si este pasa, C añade un hook `PreToolUse` que busque `git <verbo que cambia el repo>` en cualquier parte de la orden, y se repite la prueba.
5. **(A) Commit:** `chore(harness): CLAUDE.md para implementar, convenciones de BD y vetos`.

## 2. Fase 1 — Esqueleto del monorepo (~1,5 h, entorno)

| Paso | Qué | Comprobación |
|---|---|---|
| 1.1 | `package.json` raíz con workspaces npm (`backend`, `frontend`, `compartido`); versión de Node fijada (`.nvmrc` y `engines`) con la LTS vigente, comprobada en nodejs.org | `npm install` limpio |
| 1.2 | `backend/`: NestJS mínimo con prefijo `/v1`; quitar la configuración de Jest del CLI | Arranca |
| 1.3 | `frontend/`: Vite + React + TS, con proxy de Vite hacia la API (mismo origen en desarrollo) | Se sirve |
| 1.4 | `compartido/`: paquete TS con Zod, importable desde los otros dos | Typecheck cruzado |
| 1.5 | Prisma en `backend/prisma`, `DATABASE_URL` por entorno, `.env.example` (A lo copia a `.env`) | `prisma validate` |
| 1.6 | `compose.yaml`: `db` (desarrollo, volumen) y `db-test` (tmpfs), ambas en `127.0.0.1`, puertos propios y healthcheck por TCP | `make db-up` espera a «sana» |
| 1.7 | `Makefile` con ayuda autogenerada: `install`, `db-up`, `db-down`, `db-test-reset`, `migrate`, `test`, `test-unit`, `test-int`, `lint`, `typecheck`, `ci-local`, `hooks` (después: `trazabilidad`, `openapi-check`, `e2e`) | `make help` |
| 1.8 | Vitest (sin SWC: ver decisiones), proyectos `unit` e `integration` (`globalSetup` con `prisma migrate deploy` en `db-test`). Test mínimo: módulo NestJS que inyecta un servicio + petición Supertest contra `db-test` | **Si en ≤ 1 h no pasa, Jest en el backend.** Se anota la decisión |
| 1.9 | oxlint + Prettier, `tsc --noEmit` en los tres paquetes | `make lint typecheck` en verde |

## 3. Fase 2 — Guardarraíles y CI (~2,75 h, entorno, + 2 h repartidas)

- **2.1 (C) `.github/workflows/ci.yml` (~1,25 h).** Push a `feature/**` y PR. Trabajo `calidad` (instalación, lint, tipos, unitarios, secretos) y trabajo `integracion` (servicio PostgreSQL, `migrate deploy`, tests de integración). `permissions: contents: read`, `concurrency` que cancela, `timeout-minutes`, acciones fijadas a SHA completo (resuelto por red con `gh api`, solo lectura), recuento de tests en el resumen de la ejecución. **Sin secretos**: en CI no se llama a la IA real. Mismo comando en local y en CI: `make ci-local`.
- **2.2 (C) Secretos y aviso de tests (~0,75 h).** `scripts/secretos.sh` con dos modos (diff preparado y árbol entero): claves con forma conocida, ficheros `.env`, correos fuera de los dominios de demostración. `.githooks/pre-commit` lo ejecuta y avisa si el commit modifica un test que ya estaba en `HEAD`. **(A)** lo activa una vez con `make hooks`. Calibración pasando el modo de árbol entero por el repo actual. El mismo script corre en CI.
- **2.3 (C) Proceso del agente (~0,75 h).** `.claude/skills/pieza-tdd/SKILL.md` (el bucle de la sección 4, con una sección final de lecciones), `.claude/agents/revisor.md` (`Read`, `Grep`, `Glob`, `Bash(git diff:*)`, `Bash(git log:*)`; si no hay graves, lo dice) y `REVIEW.md` (graves: contradice `producto.md`, rompe el aislamiento o el 404 de RF-24, transición no atómica de RF-36, filtra datos, contrato desfasado; máximo 5 sugerencias; cita `fichero:línea` o calla).
- **2.4 (A) Primer PR** `chore/entorno` → `feature/entrega-2-jsg`; CI en verde en GitHub. **Control negativo:** en una rama desechable, un test que falla a propósito pone el CI en rojo; después se borra.
- **2.5 Trazabilidad (~1 h, justo después de P1).** `scripts/trazabilidad.mjs` sin dependencias: extrae de `producto.md` los códigos RF/RI/RC y los títulos `Escenario:` y los busca en los títulos de los tests. Falla con códigos o títulos inexistentes; informa de lo no cubierto. En `make ci-local` y en CI. Ignora la sección 20.1 (lo recortado) y los RF-03 y RF-04, que quedan fuera del MVP.
- **2.6 Deriva del OpenAPI (~1 h, en P4).** `@nestjs/swagger` y `npm run openapi:generate`, que escribe `docs/api/openapi.json` sin abrir puerto. En CI: generar y `git diff --exit-code docs/api/openapi.json`.
- **2.7 Alineación y mantenimiento (~1 h, antes de P1; feedback de la Entrega 1).** `scripts/alineacion.mjs` (sin dependencias) y `make alineacion`, dentro de `ci-calidad`: README y `producto.md` alineados en diagramas, códigos, secciones citadas, historias, rutas, entidades, cifras clave y funciones recortadas, con control negativo (`--probar`). `.github/dependabot.yml` (npm y GitHub Actions, semanal). Cubre la fase de Mantenimiento del ciclo de vida.

## 4. Proceso de cada pieza

Una pieza = una rama, un PR, una o dos sesiones.

| # | Quién | Paso | Detalle |
|---|---|---|---|
| 1 | A | Rama y hora de inicio | `git switch -c feat/<id>-<slug> feature/entrega-2-jsg`; hora en `docs/registro-horas.md` |
| 2 | C | Explorar | Secciones de `producto.md` de la pieza y código existente; lista de RF/RI/RC y escenarios que entran y que **quedan fuera** |
| 3 | C | Plan, y **para** | Ficheros por capa; lista código → test (unitario o de integración); decisiones abiertas (orden 404→403→409, carreras, `ON DELETE`); contrato (rutas, códigos, forma del cuerpo) |
| 4 | A | Aprobar | O corregir. Si choca con `producto.md`: cuestión abierta, no se inventa |
| 5 | C | Tests en rojo | Títulos `[RF-xx] …` y título exacto en los de escenarios. `make test` con el **motivo de fallo de cada test**. Ninguno nace en verde: los que esperan un error llevan un control positivo |
| 6 | A | Revisar y **congelar** | ~10 min: ¿dicen lo que dice el documento? Commit `test(<ámbito>): … (rojo)` |
| 7 | C | Implementar | Hasta `make ci-local` en verde. **No toca tests.** Si cree que uno está mal, para y plantea una disputa (test, línea, qué dice el documento, qué exige el test, qué propone) |
| 8 | C | Verificar | `git diff --stat HEAD` sobre los tests, vacío; `make ci-local` completo; OpenAPI regenerado si cambió la API; informe: qué cambió, qué se comprobó y cómo, qué no se pudo comprobar |
| 9 | C | Revisor | Subagente `revisor` sobre `git diff --merge-base feature/entrega-2-jsg` y los ficheros sin seguimiento; los graves se arreglan con el visto bueno de A |
| 10 | A | Cerrar | Commit `feat(<ámbito>): …` (mensaje sugerido por C; el `pre-commit` revisa secretos y avisa si se tocó un test), push, PR con la descripción redactada por C (escenarios cubiertos, decisiones, lo que queda fuera, hallazgos del revisor), CI en verde, merge |
| 11 | A | Apuntar | Horas reales (y en el ticket del README si es BD-1, BE-1 o FE-1); 1 o 2 prompts candidatos para `prompts.md`; si algo falló, C añade una lección a la skill |

- **Disputa aceptada:** C corrige el test, vuelve a mostrar el rojo y A hace commit `test(...): corrige … (disputa)`.
- **CI en rojo tras el push:** C lee el registro con `gh run view --log-failed` (solo lectura) y lo arregla en la misma rama.
- **Pieza terminada cuando:** tests en verde en CI, ningún test tocado tras el rojo (o disputa documentada), sin graves abiertos, trazabilidad sin errores, OpenAPI al día y horas anotadas.

## 5. Piezas, en orden

| Pieza | Ticket / PR | Alcance | Tests clave | h |
|---|---|---|---|---|
| **P1. Motor de reglas y catálogo** | BE-1 (parte 1) | Función pura (campos + definiciones + fecha de referencia → resultados): comprobaciones de 6.5, condicionales «no aplica», puntuación (RF-10), pregunta de plantilla y copia de la regla (RF-12, RF-28), términos vagos (RF-11), catálogo RI/RC como configuración tras una interfaz (RF-25, RF-26), hash del catálogo | Unitarios: cada comprobación cumple/no cumple; `noFutura` con fecha fija; cada regla RI y RC; el motor igual con otra fuente en memoria; estabilidad de códigos y claves. Después: **2.5** | 1,5 |
| **P2. Modelo de datos** | **BD-1 → PR 1** | Esquema Prisma de la oleada 1 (sección 9): usuario, equipo, membresía, sesión, petición, versión, análisis y resultados, transición, decisión, aclaración, sugerencia; `CHECK`, únicas y foráneas según las convenciones; repositorios con contexto de equipo **obligatorio en su firma**. Sin `INVITACION` (20.1 de `producto.md`). Disparadores de solo añadir: oleada 2. Desde P1: `RESULTADO_REGLA.detalle` es una columna *nullable* (en el MVP siempre `null`) | Integración: un repositorio no devuelve datos de otro equipo; una membresía por usuario; versión única por petición | 1,1 |
| **P3. Cuentas, equipos y sesión** | — | RF-01, RF-02, RF-29, RF-33; Argon2id; sesión en servidor con hash del token, 8 h sin renovación, **reloj inyectable**; guard con usuario, equipo activo y rol; mensajes genéricos 400/401. **Sin** invitaciones, límite de intentos ni `X-Forwarded-For` (20.1 de `producto.md`) | Registro, login, logout que invalida, caducidad a las 8 h (21.8); el guard distingue los dos roles | 1 |
| **P4b. Rebanada vertical** | — | **Se adelanta** (feedback de la Entrega 1): registro y login, crear petición (RF-05, con su primer análisis), `GET /reglas` y panel de reglas en pantalla, con el proxy de Vite y **sin clave de IA**. La petición se crea sin campos (RF-05): las fechas `DD/MM/AAAA` no se normalizan hasta P4. Se hace antes de completar ninguna capa: dirá enseguida si las horas cuadran | Manual, documentado como «verificado a mano»; el servicio de creación con un test de integración | 1 |
| **Punto de control 1** | — | Horas reales P1–P4b (el primer recorrido de punta a punta ya funciona) frente a lo estimado; si la desviación supera el 30 %, se replanifica | — | — |
| **P4. Peticiones y versiones** | **BE-1 (parte 2) → PR 2** | RF-05–07 (la creación inicial ya está en P4b), RF-09 al guardar, RF-18, RF-23, RF-24 (siempre 404), RF-27 (`GET /reglas`), RF-30; conflicto de versión (409); **test de aislamiento que recorre todos los endpoints y falla si hay una ruta no registrada**. **2.6 OpenAPI** | Escenarios 21.1, 21.3, 21.5 (guardado: dos guardados sobre la misma versión, uno 409); visibilidad de RF-23 | 1,25 |
| **P5. Estados y revisión** | — | RF-19 (422/409), RF-20 (403 sobre la propia, único revisor; el plazo de 7 días está fuera del MVP), RF-21, RF-31, RF-34, RF-36 (`UPDATE` condicionado + `TRANSICION` + `DECISION` en una transacción); orden 404→403→409; `enviada_en` visto | 21.4, 21.5 (dos decisiones simultáneas, una 409), 21.6, 21.7 (solo el del único revisor) | 1,25 |
| **P6. Compositor y exportación** (H5, **con OpenSpec**) | — | RF-32 con las plantillas de 6.8 como función pura; `GET /salida` y `GET /exportacion` (RF-22). Experimento de OpenSpec ([ADR 0001](adr/0001-openspec-solo-como-experimento-en-h5.md)): instalar la CLI comprobando su versión, `openspec init` solo para Claude Code, revisar lo generado antes del commit; `proposal` y `design` sustituyen al plan; `tasks` empieza por los tests y se mantiene el commit en rojo; `apply`, `verify` y `archive`; valoración al cerrar | Unitarios de plantillas; 21.9 | 0,75 + 0,75–1 |
| **Punto de control 2** | — | Horas acumuladas frente a ~13,4 h + margen; decidir si P9 entra antes o después de P7 | — | — |
| **P7. Frontend** | **FE-1 → PR 3** | Pantallas de 10.5: acceso (registro y login), listado con filtros, nueva petición, **detalle con formulario dibujado desde las definiciones** (un componente por tipo de comprobación) y panel de reglas, historial, revisión con decisión, exportación | 2–3 tests de componente (Vitest + Testing Library) del formulario dinámico; el resto, el E2E | 3 |
| **P8. Integración** | — | Caddy como proxy de entrada (mismo origen, sin CORS); Dockerfiles; Compose completo; **datos de demostración, ahora imprescindibles** (única vía para un equipo con varios usuarios), solo con variable de entorno, por los servicios del dominio, idempotentes; **E2E (a)** con Playwright (`make e2e`) contra la base de pruebas | Los datos de demostración no se cargan sin la variable; E2E (a) en verde | 1,5 |
| **P9. IA con proveedor simulado** (S1, deseable) | — | Interfaz `ProveedorIA`, simulado determinista, validación con Zod y descarte (RF-14), guardado de la sugerencia, aclaraciones (RF-17), límites contando filas (429). El modo revisor (RF-35) es lo primero que se recorta | 21.2 y 21.8 (límite de la IA) | 1 |
| **Total de producto** | | | | **~13,4** (+0,75–1 del experimento de OpenSpec) |

Si P9 llega, el E2E (a) incluye el paso de pedir sugerencias; si no, se queda sin él y se dice. El adaptador real es de la oleada 2 (código de referencia en `scripts/spike/`).

## 6. Calendario

La mayor disponibilidad está entre el 22 de diciembre y el 6 de enero, así que ahí van las piezas más pesadas del núcleo y el arranque del frontend.

| Semana | Trabajo |
|---|---|
| 8–14 dic | Fases 0, 1 y 2. P1 y trazabilidad |
| 15–21 dic | P2 y P3 |
| 22–28 dic | P4b (rebanada vertical, primero), P4 + OpenAPI. **Punto de control 1** (tras P4b) |
| 29 dic–4 ene | P5, P6 y comienzo de P7. **Punto de control 2** |
| 5–11 ene | Fin de P7 y P8 |
| 12–18 ene | P9 si hay horas; cierre documental y clon limpio |
| **19 ene** | **Punto de control 3** (recortes de la sección 15) y rama lista |
| 20–22 ene | Margen y formulario de Typeform |

## 7. Cierre de la Entrega 2 (~1,5 h)

1. **(C) Clon limpio** en un directorio temporal: `make install`, `make db-up`, `make ci-local` y Compose completo.
2. **(C) README:** 1.4 instalación (verificada), 2.3 estructura real, 2.6 tests (cómo se ejecutan, qué cubren, informe de trazabilidad), 4 API (los 3 endpoints, del OpenAPI generado), 6 tickets con horas reales, 7 los tres PR, credenciales de demostración (sección 13) y lo no verificado marcado como tal. Antes, alinear con `producto.md` 1.10: BD-1 sin disparadores ni `INVITACION`, sin invitaciones, límite de intentos ni plazo, y adelgazar lo que duplica al documento.
3. **(A + C) `prompts.md`:** máximo 3 por sección, del registro automático, con herramienta, modelo y ajustes humanos.
4. **(A)** Merge de todo en `feature/entrega-2-jsg`, push, CI en verde y **formulario de Typeform**.

**Para la entrega final:** oleada 2 (proveedor real con cuotas, E2E (b), disparadores de solo añadir), revisor en CI si sobran horas, análisis de amenazas, hook de Prettier, resto del conjunto de evaluación, guía de ejecución local, apartado de despliegue, capturas y vídeo.

## 8. Riesgos

| Riesgo | Señal | Respuesta |
|---|---|---|
| Las 11 h no llegan | Desviación > 30 % en un punto de control | Margen del núcleo y orden de recorte de la sección 15 (la parte de cuentas ya está recortada; la IA se protege) |
| Vitest con NestJS | El paso 1.8 pasa de 1 h | Jest en el backend |
| Tests de concurrencia inestables | Resultado distinto entre ejecuciones | Conexiones separadas sin transacción global; si sigue, cerrar la carrera con una restricción única en vez de depender del tiempo |
| El veto de git se esquiva | Falla la prueba de la Fase 0 | Hook `PreToolUse` adicional |
| El recorrido de punta a punta llega tarde | P4b no funciona al terminar P3 | Parar y arreglarlo antes de seguir con P4: es la señal de si las horas cuadran |
