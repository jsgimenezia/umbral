/**
 * Longitud de un valor en puntos de código tras normalizar en NFC, para que una vocal acentuada
 * cuente una vez se escriba como se escriba. No recorta: eso lo decide quien llama. La usan la
 * comprobación TEXTO y la validación de máximos al guardar.
 */
export function longitud(valor: string): number {
  return Array.from(valor.normalize('NFC')).length
}
