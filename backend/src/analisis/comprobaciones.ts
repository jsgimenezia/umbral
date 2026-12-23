import type { DefinicionRegla } from '@umbral/compartido'
import { longitud } from './longitud.js'
import { MIN_CARACTERES_POR_DEFECTO } from './valores-por-defecto.js'

type Campos = Readonly<Record<string, string>>

/** Valor de un campo tal como se evalúa: recortado, y vacío si no está. */
export function valorDe(campos: Campos, clave: string): string {
  return (campos[clave] ?? '').trim()
}

/** Una condición sobre un campo vacío no se cumple (docs/producto.md, 6.5). */
export function aplica(definicion: DefinicionRegla, campos: Campos): boolean {
  const { aplicaSi } = definicion
  return !aplicaSi || valorDe(campos, aplicaSi.campoClave) === aplicaSi.igualA
}

/** Para comparar con las listas de 6.9: en minúsculas y sin acentos. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

export function contieneCifra(texto: string): boolean {
  return /\d/.test(texto)
}

/** Fecha que existe en el calendario, escrita como AAAA-MM-DD. */
function esFecha(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false
  // Date admite días que no existen y los pasa al mes siguiente: se exige que no cambie.
  const fecha = new Date(`${valor}T00:00:00Z`)
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(valor)
}

// `new URL` solo admitiría «http:ejemplo» o un enlace seguido de una frase.
function esEnlace(valor: string): boolean {
  return /^https?:\/\/\S+$/i.test(valor) && URL.canParse(valor)
}

/** Comprobación de 6.5 sobre un valor ya recortado y no vacío. */
export function cumple(
  definicion: DefinicionRegla,
  valor: string,
  fechaReferencia: string,
  valoresRelleno: readonly string[],
): boolean {
  switch (definicion.tipoComprobacion) {
    case 'TEXTO':
      return (
        longitud(valor) >=
          (definicion.minCaracteres ?? MIN_CARACTERES_POR_DEFECTO) &&
        !valoresRelleno.map(normalizar).includes(normalizar(valor))
      )
    case 'CIFRA':
      return contieneCifra(valor)
    case 'FECHA_ABSOLUTA':
      // Las fechas AAAA-MM-DD se ordenan como texto.
      return (
        esFecha(valor) && (!definicion.noFutura || valor <= fechaReferencia)
      )
    case 'ENLACE':
      return esEnlace(valor)
    case 'OPCION':
      return (definicion.opciones ?? []).some(
        (opcion) => opcion.valor === valor,
      )
  }
}
