import { fechaDeReferencia } from './fecha-referencia.js'

const dia = (instante: string) => fechaDeReferencia(new Date(instante))

describe('fecha de referencia', () => {
  it('[RF-09] en invierno, de noche, el día de Madrid va por delante del de UTC', () => {
    expect(dia('2026-12-23T22:59:59Z')).toBe('2026-12-23')
    expect(dia('2026-12-23T23:00:00Z')).toBe('2026-12-24')
    expect(dia('2026-12-31T23:30:00Z')).toBe('2027-01-01')
  })

  it('[RF-09] en verano, con dos horas de diferencia, el día de Madrid cambia a las 22:00 UTC', () => {
    expect(dia('2026-06-30T21:59:59Z')).toBe('2026-06-30')
    expect(dia('2026-06-30T22:00:00Z')).toBe('2026-07-01')
  })
})
