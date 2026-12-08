# Umbral

Umbral es una herramienta web para que un equipo de desarrollo reciba peticiones
completas: comprueba con reglas deterministas lo que falta, pregunta al solicitante
y, cuando está completa, la pasa a un revisor. Una IA opcional ayuda con sugerencias
pero nunca decide. Es un proyecto académico individual.

La fuente de verdad del producto es `docs/producto.md` (congelado). Léelo antes de
cualquier tarea y no lo contradigas. Si algo que te piden choca con él, dilo y pregunta.

## Fase actual: Entrega 2 (código funcional)

- Se construye la oleada 1 de la sección 22 de `docs/producto.md`. El plan, con el orden
  de las piezas y el proceso de cada una, está en `docs/plan-entrega-2.md`.
- Repositorio único con workspaces npm: `backend/` (NestJS), `frontend/` (React + Vite)
  y `compartido/` (esquemas Zod y tipos). Los comandos se lanzan con `make` desde la raíz;
  `make help` los lista. Si un comando no está en el Makefile, no lo inventes: pregunta.
- `scripts/spike/` es el script de medición de la IA: no se modifica ni se ejecuta contra
  el proveedor real salvo que el autor lo pida (cuesta dinero).
- Los entregables son `readme.md` y `prompts.md`, en la raíz, con los nombres y en el orden
  de sus plantillas. No los renombres ni cambies el índice.

## Cómo se construye cada pieza

- Cada pieza sigue la skill `pieza-tdd` (`.claude/skills/pieza-tdd/SKILL.md`). Mientras no
  exista, sigue la sección 4 de `docs/plan-entrega-2.md`. Resumen: explorar → plan y
  **parar a esperar aprobación** → tests en rojo con el motivo de cada fallo → el autor los
  congela con un commit → implementar hasta el verde → verificar → revisor → informe.
- **Después del commit en rojo no se toca ningún test.** Si crees que un test está mal, para
  y plantea una disputa: test, línea, qué dice `docs/producto.md`, qué exige el test y qué
  propones. Lo decide el autor.
- Título de cada test: los códigos que cubre entre corchetes (`[RF-05]`, `[RI-03]`) y, en
  los tests de un escenario de la sección 21, el título exacto del escenario.
- Ningún test nace en verde: los que esperan un error llevan un control positivo.
- Sin reloj ni red en la lógica: la fecha de referencia llega como parámetro y el reloj se
  inyecta. Los tests nunca llaman al proveedor real de IA.

## Base de datos

Convenciones (fuente única, no se copian aquí): @docs/convenciones-bd.md

## Idioma y estilo

- Escribe en castellano: documentación, comentarios, mensajes de error y títulos de tests.
  Los identificadores técnicos y los nombres de campos del modelo van tal cual están en
  `docs/producto.md`.
- Comentarios solo donde el porqué no se ve en el código.
- Diagramas en Mermaid. Tablas solo cuando comparan varias cosas.

## Reglas de trabajo

- No inventes decisiones. Lo que falte en `docs/producto.md` se marca como cuestión
  abierta o se pregunta; nunca se da por resuelto.
- No afirmes que algo funciona, está probado o está desplegado si no lo has comprobado.
  Distingue siempre entre «previsto» y «verificado».
- Todos los datos son ficticios y neutros. No uses datos reales de ninguna empresa ni
  persona, ni nombres de sectores concretos.
- Nunca escribas claves, contraseñas ni tokens reales, ni siquiera de ejemplo con aspecto
  real. Única excepción: las contraseñas de prueba de los usuarios ficticios de los datos de
  demostración (sección 13 de `docs/producto.md`), que solo valen en local. La clave de la
  IA se lee de la variable de entorno `ANTHROPIC_API_KEY`; no leas `.env`.

## Git y órdenes vetadas

- No ejecutes git que cambie el repositorio (`add`, `commit`, `push`, `switch`,
  `checkout`, `merge`, `rebase`, `reset`, `stash`…). Solo lectura: `status`, `diff`,
  `log`, `show`.
- El autor hace los commits y crea las ramas (`feat/<id>-<slug>` desde
  `feature/entrega-2-jsg`). Cuando algo merezca un commit, sugiere el mensaje
  (`tipo(ámbito): descripción`, en castellano).
- No ejecutes órdenes que borren datos. La base de pruebas se reinicia solo con
  `make db-test-reset`.
- `.claude/settings.json` veta esas órdenes. Si una queda bloqueada, no la reescribas para
  esquivar el veto: dilo y sigue por otra vía o pregunta.

## Registro de prompts

- Si existe `.claude/prompt-log.md`, ahí se guardan los prompts que lanza el autor.
  Es un archivo local, no versionado. No lo edites.
- `prompts.md` se rellena después con una selección de esos prompts, tal cual se
  lanzaron, indicando herramienta, modelo y ajustes humanos. Máximo 3 por sección.

## Al terminar una tarea

Informa de qué has cambiado, qué has comprobado y cómo (con el comando y su resultado),
y qué no has podido comprobar.
