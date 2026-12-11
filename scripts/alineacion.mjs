#!/usr/bin/env node
// Comprueba que readme.md sigue alineado con docs/producto.md (la fuente de verdad).
// Sin dependencias. Uso:
//   node scripts/alineacion.mjs            comprueba el par real y sale con 1 si hay desajustes
//   node scripts/alineacion.mjs --probar   control negativo: planta desajustes y exige que se detecten
//
// Qué comprueba (solo lo que se puede decidir mirando los textos, no la calidad de la redacción):
//   1. diagramas Mermaid que existen en los dos (mismo tipo) son idénticos;
//   2. códigos RF, RI y RC que cita el README existen en el documento, y los RF fuera del MVP
//      solo se citan para decir que están fuera;
//   3. secciones del documento que cita el README existen;
//   4. historias H1..S2 con la misma prioridad;
//   5. rutas del OpenAPI del README existen en 10.4 del documento;
//   6. cada entidad del ER tiene su fila en el README y los recuentos («N entidades») cuadran;
//   7. cifras y nombres clave que aparecen en el README aparecen en el documento;
//   8. lo recortado (invitaciones, X-Forwarded-For, plazo de 7 días) solo se nombra para decir que está fuera.

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const bloques = (texto, lenguaje) =>
  [
    ...texto.matchAll(new RegExp('```' + lenguaje + '\\n([\\s\\S]*?)```', 'g')),
  ].map((m) => m[1].trimEnd())

const norm = (s) =>
  s
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')

const CIFRAS = [
  '120 caracteres',
  '10.000 caracteres',
  '2.000 caracteres',
  '8 horas',
  '10 caracteres',
  'Argon2id',
  'claude-sonnet-5-5',
  '0,05 USD',
  '60 s',
  'Europe/Madrid',
  'UNICO_REVISOR',
]

const TERMINOS_RECORTADOS =
  /invitaci|X-Forwarded-For|\bPLAZO\b|más de 7 días|bloqueo temporal/i
const PERMITIDO =
  /fuera|recort|reservad|más adelante|\bsin\b|queda|20\.1|no (limita|necesita)|riesgo aceptado|\bsi se\b/i

export function comprobar(readme, doc) {
  const errores = []
  const e = (categoria, mensaje) => errores.push(`[${categoria}] ${mensaje}`)

  // 1. Diagramas
  const mdDoc = bloques(doc, 'mermaid')
  for (const d of bloques(readme, 'mermaid')) {
    const tipo = d.split('\n')[0].trim()
    const par = mdDoc.find((x) => x.split('\n')[0].trim() === tipo)
    if (par && norm(par) !== norm(d))
      e('diagrama', `el diagrama «${tipo}» del README difiere del documento`)
  }

  // 2. Códigos
  const rfDoc = new Set(
    [...doc.matchAll(/^- \*\*(RF-\d\d)\*\*/gm)].map((m) => m[1]),
  )
  const reglasDoc = new Set(
    [...doc.matchAll(/^\| (R[IC]-\d\d) \|/gm)].map((m) => m[1]),
  )
  const fueraMvp = new Set(
    [...doc.matchAll(/^- \*\*(RF-\d\d)\*\* \*Fuera del MVP/gm)].map(
      (m) => m[1],
    ),
  )
  readme.split('\n').forEach((linea, i) => {
    for (const [c] of linea.matchAll(/\b(RF-\d\d|R[IC]-\d\d)\b/g)) {
      const existe = c.startsWith('RF') ? rfDoc.has(c) : reglasDoc.has(c)
      if (!existe) e('código', `línea ${i + 1}: ${c} no existe en el documento`)
      if (fueraMvp.has(c) && !PERMITIDO.test(linea))
        e(
          'código',
          `línea ${i + 1}: ${c} está fuera del MVP y se cita como si no`,
        )
    }
  })

  // 3. Secciones del documento citadas desde el README
  const secciones = new Set(
    [...doc.matchAll(/^#{2,4} (\d+(?:\.\d+)*)[. ]/gm)].map((m) => m[1]),
  )
  readme.split('\n').forEach((linea, i) => {
    if (!/producto\.md/.test(linea)) return
    const citas = [
      ...linea.matchAll(/sección\s+(\d+(?:\.\d+)*)/g),
      ...linea.matchAll(/producto\.md`?,?\s*(?:sección\s*)?(\d+(?:\.\d+)*)/g),
    ].map((m) => m[1])
    for (const s of citas)
      if (!secciones.has(s))
        e('sección', `línea ${i + 1}: el documento no tiene la sección ${s}`)
  })

  // 4. Historias
  const hDoc = new Map(
    [...doc.matchAll(/^\| ([HS]\d) \|.*\| (Imprescindible|Deseable) \|/gm)].map(
      (m) => [m[1], m[2]],
    ),
  )
  for (const m of readme.matchAll(
    /^\| ([HS]\d) \|.*\| (Imprescindible|Deseable) \|/gm,
  )) {
    if (hDoc.get(m[1]) !== m[2])
      e(
        'historia',
        `${m[1]} es «${m[2]}» en el README y «${hDoc.get(m[1])}» en el documento`,
      )
  }

  // 5. Rutas del OpenAPI
  const rutasDoc = doc
  for (const m of readme.matchAll(/^ {2}(\/[^\s:]+):\s*$/gm)) {
    const ruta = m[1].replace(/\{(\w+)\}/g, ':$1')
    if (!rutasDoc.includes('`POST ' + ruta + '`'))
      e('ruta', `${ruta} no está en 10.4 del documento`)
  }

  // 6. Entidades
  const er = bloques(readme, 'mermaid').find((d) => d.startsWith('erDiagram'))
  if (er) {
    const entidades = [...er.matchAll(/^ {4}([A-Z_]+) \{/gm)].map((m) => m[1])
    for (const n of entidades)
      if (!new RegExp('^\\| `' + n + '` \\|', 'm').test(readme))
        e('entidad', `${n} no tiene fila en la tabla de entidades del README`)
    for (const m of readme.matchAll(/(\d+) (entidades|tablas)/g)) {
      if (Number(m[1]) !== entidades.length)
        e(
          'entidad',
          `el README dice «${m[0]}» y el diagrama tiene ${entidades.length}`,
        )
    }
  }

  // 7. Cifras y nombres clave
  for (const c of CIFRAS)
    if (readme.includes(c) && !doc.includes(c))
      e('cifra', `«${c}» está en el README y no en el documento`)

  // 8. Lo recortado
  readme.split('\n').forEach((linea, i) => {
    if (TERMINOS_RECORTADOS.test(linea) && !PERMITIDO.test(linea))
      e(
        'recortado',
        `línea ${i + 1}: nombra algo recortado como si siguiera: ${linea.trim().slice(0, 80)}`,
      )
  })

  return errores
}

function probar(readme, doc) {
  // [título, cambio en el README, cambio en el documento, categoría que debe saltar (null = debe salir limpio)]
  const igual = (x) => x
  const casos = [
    ['el par real está alineado', igual, igual, null],
    [
      'diagrama ER con una entidad de más',
      (r) =>
        r.replace(
          '    EQUIPO ||--o{ MEMBRESIA : tiene',
          '    EQUIPO ||--o{ MEMBRESIA : tiene\n    EQUIPO ||--o{ INVITACION : emite',
        ),
      igual,
      'diagrama',
    ],
    ['código RF inexistente', (r) => r + '\nVer RF-99.\n', igual, 'código'],
    [
      'RF fuera del MVP citado como vigente',
      (r) => r + '\nEl revisor cumple RF-03 al crear el equipo.\n',
      igual,
      'código',
    ],
    [
      'sección inexistente del documento',
      (r) => r + '\nDetalle en `docs/producto.md`, sección 99.\n',
      igual,
      'sección',
    ],
    [
      'prioridad de una historia distinta',
      (r) =>
        r.replace(
          '| H1 | Crear el equipo y entrar con mi cuenta | Imprescindible |',
          '| H1 | Crear el equipo y entrar con mi cuenta | Deseable |',
        ),
      igual,
      'historia',
    ],
    [
      'ruta que no está en el documento',
      (r) => r.replace('  /peticiones:\n', '  /peticiones/{id}/cancelar:\n'),
      igual,
      'ruta',
    ],
    [
      'recuento de entidades distinto',
      (r) => r.replace(/(\d+) entidades/, '99 entidades'),
      igual,
      'entidad',
    ],
    [
      'cifra que el documento ya no tiene',
      igual,
      (d) => d.replaceAll('Argon2id', 'Argon3id'),
      'cifra',
    ],
    [
      'función recortada presentada como vigente',
      (r) => r + '\nEl revisor genera códigos de invitación para su equipo.\n',
      igual,
      'recortado',
    ],
  ]
  let fallos = 0
  for (const [titulo, enReadme, enDoc, esperada] of casos) {
    const errores = comprobar(enReadme(readme), enDoc(doc))
    const ok =
      esperada === null
        ? errores.length === 0
        : errores.some((x) => x.startsWith(`[${esperada}]`))
    console.log((ok ? '  ok   ' : '  FALLA ') + titulo)
    if (!ok) {
      fallos++
      for (const x of errores.slice(0, 3)) console.log('        ' + x)
    }
  }
  return fallos
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const readme = readFileSync(resolve(raiz, 'readme.md'), 'utf8')
  const doc = readFileSync(resolve(raiz, 'docs/producto.md'), 'utf8')
  if (process.argv.includes('--probar')) {
    console.log('Controles negativos de alineacion.mjs:')
    const fallos = probar(readme, doc)
    if (fallos) {
      console.error(`\n${fallos} control(es) no detectaron lo que debían.`)
      process.exit(1)
    }
    console.log('\nTodos los controles negativos detectan lo plantado.')
  } else {
    const errores = comprobar(readme, doc)
    if (errores.length) {
      console.error('README y docs/producto.md NO están alineados:\n')
      for (const x of errores) console.error('  ' + x)
      console.error(`\n${errores.length} desajuste(s). Manda docs/producto.md.`)
      process.exit(1)
    }
    console.log('README y docs/producto.md alineados.')
  }
}
