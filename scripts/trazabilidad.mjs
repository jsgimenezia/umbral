#!/usr/bin/env node
// Trazabilidad entre docs/producto.md y los tests (12.3). Sin dependencias. Uso:
//   node scripts/trazabilidad.mjs            comprueba el repositorio y sale con 1 si hay errores
//   node scripts/trazabilidad.mjs --probar   control negativo: planta fallos y exige que se detecten
//
// Falla si:
//   1. un test cita entre corchetes un código RF, RI o RC que no existe o que está fuera del MVP;
//   2. un título es el de un escenario salvo por mayúsculas, acentos, puntuación o espacios;
//   3. del documento o de los tests no se lee nada (cambió el formato o la carpeta).
// Lo que aún no está cubierto solo se lista. «Cubierto» significa que un test lo nombra, no que lo
// compruebe bien: eso lo decide la revisión.

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const CARPETAS = ['backend', 'frontend', 'compartido', 'e2e']
const IGNORADAS = new Set(['node_modules', 'dist', 'coverage'])
const ES_TEST = /\.(spec|test)\.tsx?$/

// --- Documento ---

export function leerDocumento(doc) {
  // La 20.1 conserva lo recortado: nada de lo que hay en ella es vigente.
  let recortado = false
  const vigente = doc
    .split('\n')
    .filter((l) => {
      if (/^#{1,3} \d/.test(l)) recortado = /^### 20\.1 /.test(l)
      return !recortado
    })
    .join('\n')

  const codigos = (patron) => [...vigente.matchAll(patron)].map((m) => m[1])
  // Un código puede encabezar filas en varias tablas (6.2 y 6.10): cuenta una vez.
  const unicos = (patron) => [...new Set(codigos(patron))].sort()
  const fueraMvp = new Set(codigos(/^- \*\*(RF-\d\d)\*\* \*Fuera del MVP/gm))
  return {
    requisitos: unicos(/^- \*\*(RF-\d\d)\*\*/gm).filter(
      (c) => !fueraMvp.has(c),
    ),
    reglas: unicos(/^\| (R[IC]-\d\d) \|/gm),
    fueraMvp,
    escenarios: codigos(/^[ \t]*Escenario:[ \t]*(.*?)(?:[ \t]+#.*)?[ \t]*$/gm),
  }
}

// --- Tests ---

// Lo justo de TypeScript para no leer como test lo que está en un comentario, una cadena o una
// expresión regular.
const LEXEMA =
  /(?<blanco>\s+)|(?<comentario>\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<cadena>'(?:\\[\s\S]|[^'\\\n])*'|"(?:\\[\s\S]|[^"\\\n])*"|`(?:\\[\s\S]|[^`\\])*`)|(?<id>[\p{L}_$][\p{L}\p{N}_$]*)|(?<signo>[\s\S])/uy
const EXPRESION_REGULAR =
  /\/(?![*/])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/[a-z]*/y

function tokenizar(codigo) {
  const tokens = []
  let posicion = 0
  let linea = 1
  while (posicion < codigo.length) {
    const previo = tokens.at(-1)
    // Una barra abre una expresión regular salvo detrás de un valor (entonces divide) o de «<» (JSX).
    const admiteRegex =
      !previo ||
      (previo.tipo === 'signo' && !')]}<'.includes(previo.valor)) ||
      previo.valor === 'return'
    EXPRESION_REGULAR.lastIndex = posicion
    const regex = admiteRegex ? EXPRESION_REGULAR.exec(codigo) : null
    let texto
    if (regex) {
      texto = regex[0]
      tokens.push({ tipo: 'regex', valor: texto, linea })
    } else {
      LEXEMA.lastIndex = posicion
      const { groups } = LEXEMA.exec(codigo)
      const [tipo, valor] = Object.entries(groups).find(([, v]) => v)
      texto = valor
      if (tipo !== 'blanco' && tipo !== 'comentario')
        tokens.push({ tipo, valor, linea })
    }
    posicion += texto.length
    linea += texto.split('\n').length - 1
  }
  return tokens
}

const MODIFICADORES = new Set(
  'only skip todo fixme fail fails concurrent sequential each for skipIf runIf'.split(
    ' ',
  ),
)
const CON_ARGUMENTOS_PREVIOS = ['each', 'for', 'skipIf', 'runIf']
const NO_SE_EJECUTAN = ['skip', 'todo', 'fixme']

function saltarParentesis(tokens, i) {
  let nivel = 0
  for (; i < tokens.length; i++) {
    if (tokens[i].valor === '(') nivel++
    if (tokens[i].valor === ')' && --nivel === 0) return i + 1
  }
  return i
}

const sinComillas = (s) => s.slice(1, -1).replace(/\\(.)/g, '$1')

export function leerTests(ruta, texto) {
  const tokens = tokenizar(texto)
  const tests = []
  const ilegibles = []
  tokens.forEach((t, i) => {
    if (t.tipo !== 'id' || (t.valor !== 'it' && t.valor !== 'test')) return
    if (tokens[i - 1]?.valor === '.') return // `regex.test(…)`, `objeto.it`
    let j = i + 1
    const mods = []
    while (tokens[j]?.valor === '.' && tokens[j + 1]?.tipo === 'id') {
      mods.push(tokens[j + 1].valor)
      j += 2
    }
    if (!mods.every((m) => MODIFICADORES.has(m))) return // `test.describe`, `test.step`…
    if (mods.some((m) => CON_ARGUMENTOS_PREVIOS.includes(m)))
      j = tokens[j]?.tipo === 'cadena' ? j + 1 : saltarParentesis(tokens, j)
    if (tokens[j]?.valor !== '(') return
    const primero = tokens[j + 1]
    if (primero?.tipo !== 'cadena') {
      if (mods.length === 0 && primero?.valor !== ')')
        ilegibles.push(`${ruta}:${t.linea}`)
      return
    }
    let titulo = sinComillas(primero.valor)
    for (
      let k = j + 2;
      tokens[k]?.valor === '+' && tokens[k + 1]?.tipo === 'cadena';
      k += 2
    )
      titulo += sinComillas(tokens[k + 1].valor)
    tests.push({
      ruta,
      linea: primero.linea,
      titulo,
      seEjecuta: !mods.some((m) => NO_SE_EJECUTAN.includes(m)),
    })
  })
  return { tests, ilegibles }
}

// --- Comprobación ---

const GRUPO_DE_CODIGOS = /\[[^\]]*\bR[FIC]-\d+[^\]]*\]/gi

const codigosDe = (titulo) =>
  (titulo.match(GRUPO_DE_CODIGOS) ?? []).flatMap((g) =>
    g.match(/\bR[FIC]-\d+\b/gi),
  )

const sinCodigos = (titulo) => titulo.replace(GRUPO_DE_CODIGOS, '').trim()

const aproximado = (s) =>
  s
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '')

export function comprobar(doc, ficheros) {
  const d = leerDocumento(doc)
  const leidos = ficheros.map((f) => leerTests(f.ruta, f.texto))
  const tests = leidos.flatMap((l) => l.tests)
  const ilegibles = leidos.flatMap((l) => l.ilegibles)

  const errores = []
  const e = (categoria, mensaje) => errores.push(`[${categoria}] ${mensaje}`)
  for (const [nombre, lista] of [
    ['requisitos en el documento', d.requisitos],
    ['reglas en el documento', d.reglas],
    ['escenarios en el documento', d.escenarios],
    ['tests', tests],
  ])
    if (lista.length === 0) e('lectura', `no se han encontrado ${nombre}`)

  const existentes = new Set([...d.requisitos, ...d.reglas])
  const porAproximado = new Map(d.escenarios.map((s) => [aproximado(s), s]))
  const citados = new Set()
  const escenariosCubiertos = new Set()
  for (const t of tests) {
    const donde = `${t.ruta}:${t.linea}`
    for (const c of codigosDe(t.titulo)) {
      if (d.fueraMvp.has(c))
        e('fuera del MVP', `${donde}: ${c} está fuera del MVP`)
      else if (!existentes.has(c))
        e('código', `${donde}: ${c} no existe en el documento`)
      else if (t.seEjecuta) citados.add(c)
    }
    const titulo = sinCodigos(t.titulo)
    const escenario = porAproximado.get(aproximado(titulo))
    if (escenario === undefined) continue
    if (escenario !== titulo)
      e(
        'título',
        `${donde}: «${titulo}» no es exacto; el escenario es «${escenario}»`,
      )
    else if (t.seEjecuta) escenariosCubiertos.add(escenario)
  }

  const grupo = (nombre, todos, cubiertos) => ({
    nombre,
    total: todos.length,
    pendientes: todos.filter((x) => !cubiertos.has(x)),
  })
  return {
    errores,
    ilegibles,
    tests: tests.length,
    grupos: [
      grupo('Requisitos (RF)', d.requisitos, citados),
      grupo(
        'Reglas de incidencia (RI)',
        d.reglas.filter((c) => c.startsWith('RI')),
        citados,
      ),
      grupo(
        'Reglas de cambio (RC)',
        d.reglas.filter((c) => c.startsWith('RC')),
        citados,
      ),
      grupo('Escenarios (21)', d.escenarios, escenariosCubiertos),
    ],
  }
}

// --- Control negativo ---

const DOC_DE_PRUEBA = `
## 5. Requisitos funcionales
- **RF-03** *Fuera del MVP desde la versión 1.10.*
- **RF-05** Crear una petición.
- **RF-09** Evaluar cada versión.

### 6.2 Reglas
| RI-01 | Qué se observa | \`observacion\` |
| RC-01 | Comportamiento actual | \`comportamiento_actual\` |

### 6.10 Preguntas de plantilla
| RI-01 | ¿Qué se observa? |
| RC-01 | ¿Qué ocurre ahora? |

### 20.1 Lo recortado
- **RF-77** Solo está en lo recortado.
Escenario: Autoaprobación dentro de la 20.1
## 21. Escenarios
Escenario: La sesión caduca a las 8 horas aunque haya actividad   # 6.9 -> 401
Escenario: Se avisa de un término vago                            # RF-09
Escenario recortado: Autoaprobación por plazo de 7 días           # RF-05
`

const TESTS_CORRECTOS = `
// it('[RF-99] comentado', () => {})
/* test('[RF-03] comentado', () => {}) */
const ejemplo = "it('[RF-99] dentro de una cadena')"
const comillas = /['"\`]/
/x/.test('[RF-99] no es un test')
describe('[RF-99] los describe no se leen', () => {
  it('[RF-05] crea', () => {})
  it('[RF-05, RF-09] crea y evalúa', () => {})
  it(
    '[RI-01] un título largo que Prettier deja en su propia línea',
    () => {},
  )
  it.each([1, 2])('[RC-01] caso %s', () => {})
  it('[RF-09] Se avisa de un término vago', () => {})
  it('autoaprobación por plazo de 7 días', () => {})
  it('autoaprobación dentro de la 20.1', () => {})
})
`

function probar() {
  // [título, fuente del test, categoría que debe saltar (null = debe salir limpio)]
  const casos = [
    ['un conjunto correcto sale limpio', TESTS_CORRECTOS, null],
    ['código RF inexistente', `it('[RF-99] x', f)`, 'código'],
    ['regla inexistente', `it('[RI-99] x', f)`, 'código'],
    ['código mal escrito', `it('[RF-5] x', f)`, 'código'],
    ['segundo código de la lista', `it('[RF-05, RF-99] x', f)`, 'código'],
    ['código que solo está en la 20.1', `it('[RF-77] x', f)`, 'código'],
    ['título partido en líneas', `it(\n  '[RF-99] x',\n  f,\n)`, 'código'],
    ['test con it.each', `it.each([[1]])('[RF-99] %s', f)`, 'código'],
    ['test detrás de una regex', `const r = /'/\ntest('[RF-99]', f)`, 'código'],
    ['RF fuera del MVP', `it('[RF-03] x', f)`, 'fuera del MVP'],
    [
      'escenario con otras mayúsculas',
      `it('se avisa de un Término vago', f)`,
      'título',
    ],
    [
      'escenario sin un acento',
      `it('Se avisa de un termino vago', f)`,
      'título',
    ],
    [
      'escenario con otra puntuación',
      `it('Se avisa de un término vago.', f)`,
      'título',
    ],
    [
      'escenario con otros espacios',
      `it('[RF-09] Se avisa de un  término vago', f)`,
      'título',
    ],
    ['ningún test', `const nada = 1`, 'lectura'],
  ]
  let fallos = 0
  const anotar = (titulo, ok, detalle = []) => {
    console.log((ok ? '  ok    ' : '  FALLA ') + titulo)
    if (!ok) {
      fallos++
      for (const x of detalle) console.log('          ' + x)
    }
  }
  const con = (texto) =>
    comprobar(DOC_DE_PRUEBA, [{ ruta: 'plantado.spec.ts', texto }])

  for (const [titulo, texto, esperada] of casos) {
    const { errores } = con(texto)
    const ok =
      esperada === null
        ? errores.length === 0
        : errores.some((x) => x.startsWith(`[${esperada}]`))
    anotar(titulo, ok, errores)
  }

  anotar(
    'el error dice fichero y línea',
    con(`\n\nit('[RF-99] x', f)`).errores[0]?.includes('plantado.spec.ts:3:'),
  )
  const recuento = (r) =>
    r.grupos.map((g) => `${g.total - g.pendientes.length}/${g.total}`).join(' ')
  const correcto = recuento(con(TESTS_CORRECTOS))
  anotar('el recuento del conjunto correcto', correcto === '2/2 1/1 1/1 1/2', [
    correcto,
  ])
  const saltado = recuento(con(`it.skip('[RF-05] x', f)\nit.todo('[RI-01]')`))
  anotar('un test saltado no cubre', saltado === '0/2 0/1 0/1 0/2', [saltado])
  return fallos
}

// --- Orden ---

function buscarTests(carpeta) {
  if (!existsSync(carpeta)) return []
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((f) => {
    const ruta = join(carpeta, f.name)
    if (f.isDirectory()) return IGNORADAS.has(f.name) ? [] : buscarTests(ruta)
    return ES_TEST.test(f.name) ? [ruta] : []
  })
}

function informar({ grupos, ilegibles, tests }, ficheros) {
  console.log(`Trazabilidad: ${tests} tests en ${ficheros} ficheros.\n`)
  for (const g of grupos) {
    console.log(
      `${g.nombre}: ${g.total - g.pendientes.length}/${g.total} cubiertos`,
    )
    if (g.pendientes.length === 0) continue
    if (g.nombre.startsWith('Escenarios'))
      for (const s of g.pendientes) console.log(`  sin cubrir: ${s}`)
    else console.log(`  sin cubrir: ${g.pendientes.join(', ')}`)
  }
  if (ilegibles.length)
    console.log(
      `\nAviso: título no literal, no se ha leído: ${ilegibles.join(', ')}`,
    )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--probar')) {
    console.log('Controles negativos de trazabilidad.mjs:')
    const fallos = probar()
    if (fallos) {
      console.error(`\n${fallos} control(es) no detectaron lo que debían.`)
      process.exit(1)
    }
    console.log('\nTodos los controles negativos detectan lo plantado.')
  } else {
    const ficheros = CARPETAS.flatMap((c) => buscarTests(join(raiz, c)))
      .sort()
      .map((ruta) => ({
        ruta: relative(raiz, ruta),
        texto: readFileSync(ruta, 'utf8'),
      }))
    const resultado = comprobar(
      readFileSync(resolve(raiz, 'docs/producto.md'), 'utf8'),
      ficheros,
    )
    informar(resultado, ficheros.length)
    if (resultado.errores.length) {
      console.error('\nLos tests y docs/producto.md NO cuadran:\n')
      for (const x of resultado.errores) console.error('  ' + x)
      console.error(
        `\n${resultado.errores.length} error(es). Manda docs/producto.md.`,
      )
      process.exit(1)
    }
    console.log('\nSin códigos ni títulos erróneos.')
  }
}
