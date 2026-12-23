import type { DefinicionRegla } from '@umbral/compartido'

/**
 * SHA-256 en hexadecimal del catálogo en forma canónica: reglas ordenadas por código, claves de
 * cada objeto ordenadas y las opciones en su orden. El vocabulario de términos vagos y la lista
 * de relleno no forman parte del catálogo de reglas (docs/producto.md, 6.4.17).
 */
export function versionCatalogo(
  _definiciones: readonly DefinicionRegla[],
): string {
  throw new Error('no implementado')
}
