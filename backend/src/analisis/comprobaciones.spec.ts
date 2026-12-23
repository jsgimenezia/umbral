import type { DefinicionRegla } from '@umbral/compartido'
import { longitud } from './longitud.js'
import { evaluar } from './motor.js'
import {
  VOCABULARIO_POR_DEFECTO,
  type Vocabulario,
} from './valores-por-defecto.js'

const HOY = '2026-12-23'

function regla(cambios: Partial<DefinicionRegla>): DefinicionRegla {
  return {
    codigo: 'X-01',
    tipoPeticion: 'CAMBIO',
    etiqueta: 'Regla de prueba',
    campoClave: 'campo',
    tipoComprobacion: 'TEXTO',
    plantillaPregunta: '¿Pregunta de prueba?',
    severidad: 'OBLIGATORIA',
    ...cambios,
  }
}

/** Estado de una regla sintética para un valor. */
function estado(
  definicion: DefinicionRegla,
  valor: string,
  vocabulario?: Vocabulario,
) {
  return evaluar({ campo: valor }, [definicion], HOY, vocabulario).resultados[0]
    ?.estado
}

/** Cada valor junto a su estado, para que un fallo diga cuál es. */
function estados(definicion: DefinicionRegla, valores: string[]) {
  return valores.map((valor) => [valor, estado(definicion, valor)])
}

const todos = (valores: string[], esperado: 'CUMPLE' | 'NO_CUMPLE') =>
  valores.map((valor) => [valor, esperado])

describe('comprobación TEXTO', () => {
  const texto = regla({ minCaracteres: 10 })

  it('[RF-09] TEXTO: cumple con 10 caracteres tras recortar y no con 9', () => {
    expect(estado(texto, 'abcdefghij')).toBe('CUMPLE')
    expect(estado(texto, '   abcdefghi   ')).toBe('NO_CUMPLE')
    expect(estado(texto, '')).toBe('NO_CUMPLE')
    expect(estado(texto, '              ')).toBe('NO_CUMPLE')
  })

  it('[RF-09] TEXTO: sin minCaracteres en la regla se exigen 10', () => {
    const sinMinimo = regla({})

    expect(estado(sinMinimo, 'abcdefghij')).toBe('CUMPLE')
    expect(estado(sinMinimo, 'abcdefghi')).toBe('NO_CUMPLE')
  })

  it('[RF-09] TEXTO: la longitud se cuenta en puntos de código tras normalizar en NFC', () => {
    // Nueve letras cuyas tildes van como caracteres combinantes: 18 unidades, 9 caracteres.
    const nueveDescompuestas = 'á'.normalize('NFD').repeat(9)

    expect(longitud(nueveDescompuestas)).toBe(9)
    expect(longitud('😀😀')).toBe(2)
    expect(longitud('  a  ')).toBe(5)
    expect(estado(texto, nueveDescompuestas)).toBe('NO_CUMPLE')
    expect(estado(texto, `${nueveDescompuestas}b`)).toBe('CUMPLE')
  })

  it('[RF-09] TEXTO: con un mínimo bajo, los valores de relleno no cumplen', () => {
    const corta = regla({ minCaracteres: 1 })
    const rellenos = [
      'n/a',
      'na',
      '-',
      '.',
      '?',
      'tbd',
      'xxx',
      'pendiente',
      'N/A',
      ' Pendiente ',
      'PÉNDIENTE',
    ]

    expect(estados(corta, rellenos)).toEqual(todos(rellenos, 'NO_CUMPLE'))
    expect(estado(corta, 'no')).toBe('CUMPLE')
    expect(estado(corta, 'pendiente de revisar')).toBe('CUMPLE')
  })

  it('[RF-09] TEXTO: la lista de relleno se puede sustituir', () => {
    const vocabulario = {
      ...VOCABULARIO_POR_DEFECTO,
      valoresRelleno: ['sin especificar'],
    }

    expect(estado(texto, 'Sin especificar', vocabulario)).toBe('NO_CUMPLE')
    expect(estado(texto, 'Sin especificar')).toBe('CUMPLE')
  })
})

describe('comprobación CIFRA', () => {
  const cifra = regla({ tipoComprobacion: 'CIFRA' })

  it('[RF-09] CIFRA: cumple con dígitos, con coma, punto o %', () => {
    const valores = [
      '12',
      '3,5',
      '3.5',
      '40 %',
      '+15%',
      'unos 200 usuarios',
      // Limitación declarada en 6.5: solo se comprueba la forma.
      'lo antes posible, 3',
    ]

    expect(estados(cifra, valores)).toEqual(todos(valores, 'CUMPLE'))
  })

  it('[RF-09] CIFRA: no cumple sin dígitos, aunque el número esté escrito con palabras', () => {
    const valores = ['quince por ciento', 'muchos usuarios', '%', '', '   ']

    expect(estados(cifra, valores)).toEqual(todos(valores, 'NO_CUMPLE'))
  })
})

describe('comprobación FECHA_ABSOLUTA', () => {
  const fecha = regla({ tipoComprobacion: 'FECHA_ABSOLUTA' })
  const noFutura = regla({
    tipoComprobacion: 'FECHA_ABSOLUTA',
    noFutura: true,
  })

  it('[RF-09] FECHA_ABSOLUTA: cumple una fecha válida en formato AAAA-MM-DD', () => {
    const valores = ['2026-12-20', '2024-02-29', ' 2026-01-31 ']

    expect(estados(fecha, valores)).toEqual(todos(valores, 'CUMPLE'))
  })

  it('[RF-09] FECHA_ABSOLUTA: no cumplen las expresiones relativas, las fechas imposibles ni otros formatos', () => {
    const valores = [
      'ayer',
      'anteayer',
      '2026-02-30',
      '2026-02-29',
      '2026-13-01',
      '2026-00-10',
      // Al guardar se normaliza; el motor solo admite la forma normalizada.
      '20/12/2026',
      '2026-1-5',
      '2026-12-20 10:00',
      '',
    ]

    expect(estados(fecha, valores)).toEqual(todos(valores, 'NO_CUMPLE'))
  })

  it('[RF-09] FECHA_ABSOLUTA: con noFutura admite la fecha de referencia y rechaza el día siguiente', () => {
    expect(estado(noFutura, '2026-12-23')).toBe('CUMPLE')
    expect(estado(noFutura, '2026-12-24')).toBe('NO_CUMPLE')
    expect(estado(noFutura, '2027-01-01')).toBe('NO_CUMPLE')
    expect(estado(fecha, '2027-01-01')).toBe('CUMPLE')
  })
})

describe('comprobación ENLACE', () => {
  const enlace = regla({ tipoComprobacion: 'ENLACE' })

  it('[RF-09] ENLACE: cumple una URL con esquema http o https', () => {
    const valores = [
      'http://diseno.example',
      'https://diseno.example/login-v2',
      'HTTPS://diseno.example/a?b=1#c',
      ' https://diseno.example ',
    ]

    expect(estados(enlace, valores)).toEqual(todos(valores, 'CUMPLE'))
  })

  it('[RF-09] ENLACE: no cumplen otros esquemas, las URL sin «//», el texto con un enlace dentro ni un enlace seguido de una frase', () => {
    const valores = [
      'http:ejemplo',
      'ftp://diseno.example',
      'javascript:alert(1)',
      'diseno.example',
      'https://',
      'ver https://diseno.example',
      'https://diseno.example/login y mira también el otro',
      '',
    ]

    expect(estados(enlace, valores)).toEqual(todos(valores, 'NO_CUMPLE'))
  })
})

describe('comprobación OPCION', () => {
  const opcion = regla({
    tipoComprobacion: 'OPCION',
    opciones: [
      { valor: 'SI', etiqueta: 'Sí' },
      { valor: 'DESCONOCIDO', etiqueta: 'Se desconoce' },
    ],
  })

  it('[RF-09] OPCION: cumple un valor de la lista', () => {
    const valores = ['SI', 'DESCONOCIDO']

    expect(estados(opcion, valores)).toEqual(todos(valores, 'CUMPLE'))
  })

  it('[RF-09] OPCION: no cumple la etiqueta ni un valor que no está en la lista', () => {
    const valores = ['Sí', 'Se desconoce', 'si', 'NO', '']

    expect(estados(opcion, valores)).toEqual(todos(valores, 'NO_CUMPLE'))
  })
})
