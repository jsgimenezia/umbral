import type { Analisis, TipoPeticion } from '@umbral/compartido'
import type { FuenteReglas } from '../reglas/fuente-reglas.js'
import {
  VOCABULARIO_POR_DEFECTO,
  type Vocabulario,
} from './valores-por-defecto.js'

export interface AnalisisVersionado extends Analisis {
  versionCatalogo: string
}

/** Evalúa los campos con las reglas que entrega la fuente para ese tipo. */
export function analizar(
  _fuente: FuenteReglas,
  _tipo: TipoPeticion,
  _campos: Readonly<Record<string, string>>,
  _fechaReferencia: string,
  _vocabulario: Vocabulario = VOCABULARIO_POR_DEFECTO,
): Promise<AnalisisVersionado> {
  throw new Error('no implementado')
}
