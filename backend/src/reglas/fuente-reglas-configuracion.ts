import type { DefinicionRegla, TipoPeticion } from '@umbral/compartido'
import { CATALOGO_POR_DEFECTO } from './catalogo-por-defecto.js'
import type { FuenteReglas } from './fuente-reglas.js'
import { versionCatalogo } from './version-catalogo.js'

/** Lee las reglas de la configuración del backend; todos los equipos comparten las mismas. */
export class FuenteReglasConfiguracion implements FuenteReglas {
  // Se calcula al construir la fuente, es decir, al arrancar (docs/producto.md, 6.4.17).
  private readonly hash = versionCatalogo(CATALOGO_POR_DEFECTO)

  reglasDe(tipo: TipoPeticion): Promise<readonly DefinicionRegla[]> {
    return Promise.resolve(
      CATALOGO_POR_DEFECTO.filter((regla) => regla.tipoPeticion === tipo),
    )
  }

  version(): Promise<string> {
    return Promise.resolve(this.hash)
  }
}
