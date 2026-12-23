import type { Analisis, DefinicionRegla } from '@umbral/compartido'
import {
  VOCABULARIO_POR_DEFECTO,
  type Vocabulario,
} from './valores-por-defecto.js'

/**
 * Motor de reglas: función pura, sin red, reloj ni IA (docs/producto.md, 6.5 y 10.3).
 * `fechaReferencia` es un día AAAA-MM-DD.
 */
export function evaluar(
  _campos: Readonly<Record<string, string>>,
  _definiciones: readonly DefinicionRegla[],
  _fechaReferencia: string,
  _vocabulario: Vocabulario = VOCABULARIO_POR_DEFECTO,
): Analisis {
  throw new Error('no implementado')
}
