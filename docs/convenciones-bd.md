# Convenciones de base de datos

Fuente única de las reglas de base de datos de Umbral (PostgreSQL + Prisma). `CLAUDE.md` la importa:
si una regla cambia, se cambia aquí y en ningún otro sitio. Las reglas de negocio están en
`docs/producto.md`; aquí solo está cómo se trasladan a la base. Si las dos se contradicen, manda
`docs/producto.md`.

## 1. Los dominios cerrados los impone la base

Estados, roles, tipos y orígenes se declaran como `enum` de Prisma (tipo nativo de PostgreSQL). Los
rangos y formas que el tipo no expresa (por ejemplo, número de versión mayor o igual que 1) llevan un
`CHECK`, que Prisma no genera: la migración se crea con `prisma migrate dev --create-only` y se añade
a mano en su `migration.sql`.

**Por qué.** La validación con Zod es de la aplicación y se salta con un script, un dato de
demostración o un `INSERT` directo. La base es la última línea.

## 2. Toda clave foránea declara su `onDelete`, con el porqué al lado

Cada relación lleva `onDelete` explícito en `schema.prisma` y un comentario con la razón. Por
defecto, `Restrict`: en el MVP no se borran equipos, usuarios ni peticiones (cancelar es un estado,
no un borrado).

**Por qué.** Lo que pasa con los hijos al borrar un padre es una decisión de negocio y tiene que
leerse en la revisión, no deducirse del SQL generado.

## 3. Todo dato de equipo se consulta con el equipo de la sesión

- Las tablas con datos de equipo llevan `equipo_id NOT NULL`, o llegan a él por una cadena de claves
  foráneas `NOT NULL`.
- Los repositorios exigen el contexto de equipo en su firma: no existe un método que lea o escriba
  datos de equipo sin recibirlo. Ese contexto sale del equipo activo de la sesión, nunca del cuerpo
  ni de la URL.
- Un recurso de otro equipo, o del propio que el usuario no puede ver, responde 404.

**Por qué.** Es el aislamiento decidido en `docs/producto.md` (10.3, RF-24). Si depende de acordarse
de filtrar, tarde o temprano un endpoint lo olvida.

## 4. La concurrencia la cierra la base, no el orden de las llamadas

- Restricciones únicas para lo que no puede ocurrir dos veces: número de versión por petición
  (RF-07) y una membresía por usuario (RF-29). (El código de invitación usado una sola vez, RF-04,
  está fuera del MVP: `docs/producto.md`, 20.1.)
- Cada transición de estado es un `UPDATE … WHERE id = :id AND estado = :origen` dentro de una
  transacción que inserta su fila en `TRANSICION` (y en `DECISION` si procede). Si no afecta a
  ninguna fila, es un 409 y no se registra nada (6.1, RF-36).
- Los tests de concurrencia usan conexiones separadas y peticiones simultáneas reales, sin envolver
  el test en una transacción global.

**Por qué.** Una comprobación previa en el código («¿sigue en borrador?») no protege de dos
peticiones que llegan a la vez; la restricción o la actualización condicionada sí.

## 5. Las tablas de historial solo crecen

`VERSION_PETICION`, `ANALISIS`, `RESULTADO_REGLA`, `TRANSICION`, `DECISION`, `ACLARACION` y
`SUGERENCIA_IA` no se actualizan ni se borran desde el código. Los disparadores que lo impiden en la
base son de la oleada 2 (sección 22) y lo primero que se recorta.

**Por qué.** El historial de versiones y de transiciones es la evidencia del flujo (RF-07, RF-18,
RF-36).

## 6. Migraciones

- Una migración por cambio, con nombre descriptivo. Una migración ya aplicada no se edita: se
  escribe otra.
- El agente aplica migraciones con `prisma migrate dev` contra la base de desarrollo. No ejecuta
  órdenes que borren datos (`prisma migrate reset`, `prisma db push --force-reset`,
  `docker compose down -v`): están vetadas en `.claude/settings.json`.
- La base de pruebas es efímera y se reinicia solo con `make db-test-reset`, que recrea su contenedor
  y aplica las migraciones.

## 7. Datos

- Solo datos ficticios, en el repositorio, en los tests y en los datos de demostración.
- Los datos de demostración se crean a través de los servicios del dominio, sin inserciones directas,
  son idempotentes y solo se cargan si lo activa su variable de entorno (sección 13).
