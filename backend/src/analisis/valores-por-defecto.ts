/** Valores iniciales de docs/producto.md 6.9. Se pueden inyectar otros en el motor. */
export interface Vocabulario {
  terminosVagos: readonly string[]
  valoresRelleno: readonly string[]
}

export const MIN_CARACTERES_POR_DEFECTO = 10

export const TERMINOS_VAGOS: readonly string[] = [
  'mejorar',
  'mejora',
  'mejoras',
  'optimizar',
  'optimización',
  'arreglar',
  'arreglo',
  'rápido',
  'más rápido',
  'lento',
  'lo antes posible',
  'cuanto antes',
  'urgente',
  'asap',
  'revisar',
  'algunos',
  'varios',
  'a veces',
]

export const VALORES_RELLENO: readonly string[] = [
  'n/a',
  'na',
  '-',
  '.',
  '?',
  'tbd',
  'xxx',
  'pendiente',
]

export const VOCABULARIO_POR_DEFECTO: Vocabulario = {
  terminosVagos: TERMINOS_VAGOS,
  valoresRelleno: VALORES_RELLENO,
}
