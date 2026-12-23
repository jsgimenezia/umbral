/** Valores iniciales de docs/producto.md 6.9. Se pueden inyectar otros en el motor. */
export interface Vocabulario {
  terminosVagos: readonly string[]
  valoresRelleno: readonly string[]
}

export const TERMINOS_VAGOS: readonly string[] = []

export const VALORES_RELLENO: readonly string[] = []

export const VOCABULARIO_POR_DEFECTO: Vocabulario = {
  terminosVagos: TERMINOS_VAGOS,
  valoresRelleno: VALORES_RELLENO,
}
