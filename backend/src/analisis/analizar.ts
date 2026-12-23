import type { Analisis, TipoPeticion } from '@umbral/compartido'
import type { FuenteReglas } from '../reglas/fuente-reglas.js'
import { evaluar } from './motor.js'
import {
  VOCABULARIO_POR_DEFECTO,
  type Vocabulario,
} from './valores-por-defecto.js'

export interface AnalisisVersionado extends Analisis {
  versionCatalogo: string
}

/** Evalúa los campos con las reglas que entrega la fuente para ese tipo. */
export async function analizar(
  fuente: FuenteReglas,
  tipo: TipoPeticion,
  campos: Readonly<Record<string, string>>,
  fechaReferencia: string,
  vocabulario: Vocabulario = VOCABULARIO_POR_DEFECTO,
): Promise<AnalisisVersionado> {
  const definiciones = await fuente.reglasDe(tipo)

  return {
    ...evaluar(campos, definiciones, fechaReferencia, vocabulario),
    versionCatalogo: await fuente.version(),
  }
}
