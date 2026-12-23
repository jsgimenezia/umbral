import type { DefinicionRegla, TipoPeticion } from '@umbral/compartido'

/** Única vía de acceso a las reglas (docs/producto.md, 6.4.10 y 10.3). */
export interface FuenteReglas {
  reglasDe(tipo: TipoPeticion): Promise<readonly DefinicionRegla[]>
  /** Hash del catálogo, que cada análisis guarda en `version_catalogo` (6.4.17). */
  version(): Promise<string>
}

export const FUENTE_REGLAS = Symbol('FUENTE_REGLAS')
