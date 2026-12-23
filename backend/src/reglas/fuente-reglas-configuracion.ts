import type { DefinicionRegla, TipoPeticion } from '@umbral/compartido'
import type { FuenteReglas } from './fuente-reglas.js'

export class FuenteReglasConfiguracion implements FuenteReglas {
  reglasDe(_tipo: TipoPeticion): Promise<readonly DefinicionRegla[]> {
    throw new Error('no implementado')
  }

  version(): Promise<string> {
    throw new Error('no implementado')
  }
}
