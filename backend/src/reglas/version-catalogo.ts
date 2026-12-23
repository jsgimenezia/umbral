import { createHash } from 'node:crypto'
import type { DefinicionRegla } from '@umbral/compartido'

const porTexto = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

/** Copia del valor con las claves de todos sus objetos ordenadas; las listas no se reordenan. */
function conClavesOrdenadas(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(conClavesOrdenadas)
  if (typeof valor !== 'object' || valor === null) return valor
  return Object.fromEntries(
    Object.entries(valor)
      .sort(([a], [b]) => porTexto(a, b))
      .map(([clave, contenido]) => [clave, conClavesOrdenadas(contenido)]),
  )
}

/**
 * SHA-256 en hexadecimal del catálogo en forma canónica: reglas ordenadas por código, claves de
 * cada objeto ordenadas y las opciones en su orden. El vocabulario de términos vagos y la lista
 * de relleno no forman parte del catálogo de reglas (docs/producto.md, 6.4.17).
 */
export function versionCatalogo(
  definiciones: readonly DefinicionRegla[],
): string {
  const ordenadas = [...definiciones].sort((a, b) =>
    porTexto(a.codigo, b.codigo),
  )
  return createHash('sha256')
    .update(JSON.stringify(conClavesOrdenadas(ordenadas)))
    .digest('hex')
}
