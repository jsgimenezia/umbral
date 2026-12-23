import type { AvisoTerminoVago, DefinicionRegla } from '@umbral/compartido'
import { TERMINOS_VAGOS } from './valores-por-defecto.js'

/**
 * Avisos de términos vagos (docs/producto.md, 6.5). No se guardan: se recalculan en cada lectura.
 *
 * Hay un aviso por campo, con sus términos sin repetir y escritos como en el vocabulario. Si dos
 * términos se solapan en el texto («más rápido» contiene «rápido»), solo se lista el más largo.
 */
export function avisosTerminosVagos(
  _campos: Readonly<Record<string, string>>,
  _definiciones: readonly DefinicionRegla[],
  _terminosVagos: readonly string[] = TERMINOS_VAGOS,
): AvisoTerminoVago[] {
  throw new Error('no implementado')
}
