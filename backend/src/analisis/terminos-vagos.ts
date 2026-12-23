import type { AvisoTerminoVago, DefinicionRegla } from '@umbral/compartido'
import { aplica, contieneCifra, normalizar, valorDe } from './comprobaciones.js'
import { TERMINOS_VAGOS } from './valores-por-defecto.js'

/** El término como palabra o expresión completa, no como parte de otra. */
function patron(termino: string): RegExp {
  const palabras = normalizar(termino)
    .split(/\s+/)
    .map((palabra) => palabra.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('\\s+')
  return new RegExp(`(?<![\\p{L}\\p{N}])${palabras}(?![\\p{L}\\p{N}])`, 'gu')
}

/** Términos presentes en el texto, en el orden del vocabulario. */
function terminosEn(texto: string, terminos: readonly string[]): string[] {
  const normalizado = normalizar(texto)
  const apariciones = terminos.flatMap((termino) =>
    [...normalizado.matchAll(patron(termino))].map((hallazgo) => ({
      termino,
      inicio: hallazgo.index,
      fin: hallazgo.index + hallazgo[0].length,
    })),
  )

  // De la más larga a la más corta: se descarta la que pisa a otra ya elegida.
  const elegidas: typeof apariciones = []
  for (const actual of apariciones.sort(
    (a, b) => b.fin - b.inicio - (a.fin - a.inicio),
  )) {
    const solapa = elegidas.some(
      (otra) => actual.inicio < otra.fin && otra.inicio < actual.fin,
    )
    if (!solapa) elegidas.push(actual)
  }

  return terminos.filter((termino) =>
    elegidas.some((aparicion) => aparicion.termino === termino),
  )
}

/**
 * Avisos de términos vagos (docs/producto.md, 6.5). No se guardan: se recalculan en cada lectura.
 *
 * Hay un aviso por campo, con sus términos sin repetir y escritos como en el vocabulario. Si dos
 * términos se solapan en el texto («más rápido» contiene «rápido»), solo se lista el más largo.
 */
export function avisosTerminosVagos(
  campos: Readonly<Record<string, string>>,
  definiciones: readonly DefinicionRegla[],
  terminosVagos: readonly string[] = TERMINOS_VAGOS,
): AvisoTerminoVago[] {
  return definiciones
    .filter((d) => d.tipoComprobacion === 'TEXTO' && aplica(d, campos))
    .flatMap(({ campoClave }) => {
      const valor = valorDe(campos, campoClave)
      if (contieneCifra(valor)) return []
      const terminos = terminosEn(valor, terminosVagos)
      return terminos.length > 0 ? [{ campoClave, terminos }] : []
    })
}
