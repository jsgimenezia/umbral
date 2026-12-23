const EN_MADRID = new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Europe/Madrid',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Día AAAA-MM-DD en Europe/Madrid del instante recibido (docs/producto.md, 6.5 y 6.9). */
export function fechaDeReferencia(ahora: Date): string {
  const partes = Object.fromEntries(
    EN_MADRID.formatToParts(ahora).map(({ type, value }) => [type, value]),
  )
  return `${partes['year']}-${partes['month']}-${partes['day']}`
}
