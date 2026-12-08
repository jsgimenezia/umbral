# ADR 0001 — OpenSpec no se usa en el MVP, salvo como experimento en H5

- **Estado:** aceptada
- **Fecha:** 8 de diciembre de 2026
- **Decide:** el autor

## Contexto

OpenSpec es un flujo de desarrollo guiado por especificaciones: cada cambio lleva una propuesta, un
diseño, una lista de tareas y un delta (requisitos añadidos, modificados o retirados) que, al cerrar
el cambio, se vuelca en una spec viva (`openspec/specs/`) que pasa a ser la fuente de verdad.

En Umbral la fuente de verdad ya existe y está congelada: `docs/producto.md`, con los requisitos
(RF), las reglas (RI y RC), 20 escenarios Given/When/Then y un orden de construcción. El plan de la
Entrega 2 (`docs/plan-entrega-2.md`) estima unas 15 h de producto frente a las 11 h previstas más el
margen del núcleo.

## Decisión

1. **No se usa OpenSpec para desarrollar el MVP.**
2. **Excepción: la historia H5 (pieza P6, compositor y exportación) se hace con OpenSpec como
   experimento**, para practicar el ciclo completo (`propose`, `apply`, `verify`, `archive`). En ese
   cambio, `docs/producto.md` manda: la spec de OpenSpec es una traducción para ese cambio, y si las
   dos difieren se corrige la de OpenSpec. Se mantiene el proceso de la pieza (tests en rojo
   congelados con un commit antes de implementar).
3. **Se reconsidera después del MVP**, cuando Umbral evolucione sobre comportamiento ya construido
   (roadmap de la sección 20 de `docs/producto.md`).

## Por qué

- **Dos fuentes de verdad.** Usarlo en todo el proyecto obliga a traducir `docs/producto.md` a specs
  de OpenSpec y a mantener las dos copias sincronizadas a mano.
- **Está pensado para cambiar un sistema existente.** Su valor central es revisar el delta de
  comportamiento antes de implementar. Aquí todo es nuevo y ya está decidido: cada cambio sería un
  `ADDED` que copia requisitos, con el coste del procedimiento y sin su beneficio principal.
- **No cabe en las horas.** Estimación (no medida): entre 0,75 y 1 h más por pieza; entre 7 y 9 h en
  las nueve piezas de la Entrega 2.
- **Duplica lo que ya hay y verifica peor.** El plan con parada para aprobar, el commit en rojo y el
  script de trazabilidad cubren lo mismo. `openspec verify` lo hace el agente comparando textos y su
  resultado puede variar; el script de trazabilidad es determinista.
- **Coste de contexto.** `openspec init` añade comandos y skills de terceros que ocupan contexto del
  agente en cada sesión.
- **Choca con la congelación.** Un cambio de comportamiento exigiría a la vez un cambio de OpenSpec y
  una excepción documentada en `docs/producto.md`.

## Consecuencias

- **Lo que se gana:** una sola fuente de verdad, menos procedimiento por pieza y una práctica real
  de OpenSpec, acotada y medible.
- **Lo que cuesta:** H5 lleva más horas que una pieza normal (previsto: entre 0,75 y 1 h más) y deja
  en el repositorio una carpeta `openspec/` que solo describe la exportación. Su README tiene que
  decirlo, para que nadie la lea como la spec del producto.
- **Cómo se evalúa el experimento:** horas reales de P6 frente a las demás piezas en
  `docs/registro-horas.md`, y una valoración breve al cerrarlo (qué aportó el `design`, si `verify`
  encontró algo que los tests no, qué costó `archive`). Esa valoración decide si OpenSpec se usa
  después del MVP.
- **Si P6 se recorta** por el orden de recorte de la sección 15, el experimento se pierde con ella y
  se dice.
