import type {
  Analisis,
  DefinicionRegla,
  TipoPeticion,
} from '@umbral/compartido'
import { CATALOGO_POR_DEFECTO } from '../reglas/catalogo-por-defecto.js'
import { FuenteReglasConfiguracion } from '../reglas/fuente-reglas-configuracion.js'
import type { FuenteReglas } from '../reglas/fuente-reglas.js'
import { analizar } from './analizar.js'
import { evaluar } from './motor.js'

const HOY = '2026-12-23'

function regla(
  codigo: string,
  campoClave: string,
  cambios: Partial<DefinicionRegla> = {},
): DefinicionRegla {
  return {
    codigo,
    tipoPeticion: 'CAMBIO',
    etiqueta: `Etiqueta de ${codigo}`,
    campoClave,
    tipoComprobacion: 'TEXTO',
    minCaracteres: 10,
    plantillaPregunta: `¿Pregunta de ${codigo}?`,
    severidad: 'OBLIGATORIA',
    ...cambios,
  }
}

const VALIDO = 'un texto suficientemente largo'

const reglasDeCambio = () =>
  CATALOGO_POR_DEFECTO.filter((r) => r.tipoPeticion === 'CAMBIO')

const estadosPorCodigo = (analisis: Analisis) =>
  Object.fromEntries(
    analisis.resultados.map((r) => [r.reglaCodigo, r.estado] as const),
  )

/** Fuente distinta de la de configuración: solo comparte la interfaz. */
class FuenteEnMemoria implements FuenteReglas {
  constructor(private readonly reglas: readonly DefinicionRegla[]) {}

  reglasDe(tipo: TipoPeticion) {
    return Promise.resolve(this.reglas.filter((r) => r.tipoPeticion === tipo))
  }

  version() {
    return Promise.resolve('version-en-memoria')
  }
}

// Versiones 2 y 3 del ejemplo de docs/producto.md 2.4.
const VERSION_2 = {
  comportamiento_actual: 'Hay dos botones en el inicio de sesión…',
  comportamiento_deseado:
    'El botón de iniciar sesión sin contraseña debe ser secundario',
  actor: 'Usuarios que no recuerdan su contraseña',
  motivo:
    'Que más usuarios recuperen la contraseña y queden con sesión iniciada',
  tiene_metrica: 'SI',
  metrica_exito: '',
  motivo_sin_metrica: '',
  alcance: '',
  afecta_interfaz: 'SI',
  referencia_diseno: '',
  urgencia: '',
}

const VERSION_3 = {
  ...VERSION_2,
  metrica_exito: '+15% de recuperaciones de contraseña en 30 días',
  alcance: 'Pantalla de login, web y móvil',
  referencia_diseno: 'https://diseno.example/login-v2',
}

afterEach(() => {
  vi.useRealTimers()
})

describe('motor de reglas', () => {
  it('[RF-09] evalúa cada regla del tipo como cumple, no cumple o no aplica', () => {
    const analisis = evaluar(
      { a: VALIDO, b: 'corto', condicion: 'NO', c: VALIDO },
      [
        regla('X-01', 'a'),
        regla('X-02', 'b'),
        regla('X-03', 'c', {
          aplicaSi: { campoClave: 'condicion', igualA: 'SI' },
        }),
      ],
      HOY,
    )

    expect(analisis.resultados).toHaveLength(3)
    expect(estadosPorCodigo(analisis)).toEqual({
      'X-01': 'CUMPLE',
      'X-02': 'NO_CUMPLE',
      'X-03': 'NO_APLICA',
    })
  })

  it('[RF-09] una condición con su campo vacío no se cumple: la regla da NO_APLICA', () => {
    const definiciones = [
      regla('X-01', 'dato', {
        aplicaSi: { campoClave: 'condicion', igualA: 'SI' },
      }),
    ]
    const con = (campos: Record<string, string>) =>
      estadosPorCodigo(evaluar({ dato: VALIDO, ...campos }, definiciones, HOY))[
        'X-01'
      ]

    expect(con({})).toBe('NO_APLICA')
    expect(con({ condicion: '' })).toBe('NO_APLICA')
    expect(con({ condicion: '   ' })).toBe('NO_APLICA')
    expect(con({ condicion: 'si' })).toBe('NO_APLICA')
    expect(con({ condicion: 'SI' })).toBe('CUMPLE')
  })

  it('[RF-10] ejemplo 2.4, versión 2: 6 de 9 obligatorias, puntuación 67', () => {
    const analisis = evaluar(VERSION_2, reglasDeCambio(), HOY)

    expect(estadosPorCodigo(analisis)).toEqual({
      'RC-01': 'CUMPLE',
      'RC-02': 'CUMPLE',
      'RC-03': 'CUMPLE',
      'RC-04': 'CUMPLE',
      'RC-05': 'CUMPLE',
      'RC-06': 'NO_CUMPLE',
      'RC-07': 'NO_APLICA',
      'RC-08': 'NO_CUMPLE',
      'RC-09': 'CUMPLE',
      'RC-10': 'NO_CUMPLE',
      'RC-11': 'NO_CUMPLE',
    })
    expect(analisis.obligatorias).toEqual({ cumplidas: 6, aplicables: 9 })
    expect(analisis.recomendadas).toEqual({ cumplidas: 0, aplicables: 1 })
    expect(analisis.puntuacion).toBe(67)
    expect(analisis.completa).toBe(false)
  })

  it('[RF-10] ejemplo 2.4, versión 3: 9 de 9 obligatorias, puntuación 100 aunque falte la urgencia', () => {
    const analisis = evaluar(VERSION_3, reglasDeCambio(), HOY)

    expect(analisis.obligatorias).toEqual({ cumplidas: 9, aplicables: 9 })
    expect(analisis.puntuacion).toBe(100)
    expect(analisis.completa).toBe(true)
    expect(estadosPorCodigo(analisis)['RC-11']).toBe('NO_CUMPLE')
  })

  it('[RF-10] no cuentan las reglas «no aplica» ni las recomendadas', () => {
    const analisis = evaluar(
      { a: VALIDO, r: VALIDO },
      [
        regla('X-01', 'a'),
        regla('X-02', 'b'),
        regla('X-03', 'c', {
          aplicaSi: { campoClave: 'condicion', igualA: 'SI' },
        }),
        regla('X-04', 'r', { severidad: 'RECOMENDADA' }),
        regla('X-05', 's', { severidad: 'RECOMENDADA' }),
      ],
      HOY,
    )

    expect(analisis.obligatorias).toEqual({ cumplidas: 1, aplicables: 2 })
    expect(analisis.recomendadas).toEqual({ cumplidas: 1, aplicables: 2 })
    expect(analisis.puntuacion).toBe(50)
  })

  it('[RF-10] sin obligatorias aplicables la puntuación es 100', () => {
    const analisis = evaluar(
      {},
      [
        regla('X-01', 'a', {
          aplicaSi: { campoClave: 'condicion', igualA: 'SI' },
        }),
        regla('X-02', 'b', { severidad: 'RECOMENDADA' }),
      ],
      HOY,
    )

    expect(analisis.obligatorias).toEqual({ cumplidas: 0, aplicables: 0 })
    expect(analisis.puntuacion).toBe(100)
    expect(analisis.completa).toBe(true)
  })

  it('[RF-10] redondea al entero más cercano, y 0,5 hacia arriba', () => {
    const puntuacion = (cumplidas: number, total: number) => {
      const definiciones = Array.from({ length: total }, (_, i) =>
        regla(`X-${i}`, `c${i}`),
      )
      const campos = Object.fromEntries(
        Array.from({ length: cumplidas }, (_, i) => [`c${i}`, VALIDO]),
      )
      return evaluar(campos, definiciones, HOY).puntuacion
    }

    expect(puntuacion(1, 8)).toBe(13)
    expect(puntuacion(1, 3)).toBe(33)
    expect(puntuacion(2, 3)).toBe(67)
    expect(puntuacion(0, 3)).toBe(0)
  })

  it('[RF-12] cada regla no cumplida lleva su pregunta de plantilla', () => {
    const analisis = evaluar(
      {},
      [regla('X-01', 'a'), regla('X-02', 'b', { severidad: 'RECOMENDADA' })],
      HOY,
    )

    expect(analisis.resultados.map((r) => [r.estado, r.pregunta])).toEqual([
      ['NO_CUMPLE', '¿Pregunta de X-01?'],
      ['NO_CUMPLE', '¿Pregunta de X-02?'],
    ])
  })

  it('[RF-19] completa solo si ninguna obligatoria aplicable está en «no cumple»', () => {
    const definiciones = [
      regla('X-01', 'a'),
      regla('X-02', 'b', {
        aplicaSi: { campoClave: 'condicion', igualA: 'SI' },
      }),
      regla('X-03', 'r', { severidad: 'RECOMENDADA' }),
    ]
    const completa = (campos: Record<string, string>) =>
      evaluar(campos, definiciones, HOY).completa

    expect(completa({ a: VALIDO })).toBe(true)
    expect(completa({ a: VALIDO, condicion: 'SI' })).toBe(false)
    expect(completa({ a: VALIDO, condicion: 'SI', b: VALIDO })).toBe(true)
    expect(completa({ r: VALIDO })).toBe(false)
  })

  it('[RF-15] la misma entrada da el mismo resultado, sin depender del reloj ni modificarla', () => {
    const campos = Object.freeze({ a: VALIDO, f: '2026-12-24' })
    const definiciones = Object.freeze([
      Object.freeze(regla('X-01', 'a')),
      Object.freeze(
        regla('X-02', 'f', {
          tipoComprobacion: 'FECHA_ABSOLUTA',
          noFutura: true,
        }),
      ),
    ])

    vi.useFakeTimers()
    vi.setSystemTime(new Date('2000-01-01T12:00:00Z'))
    const antes = evaluar(campos, definiciones, HOY)
    vi.setSystemTime(new Date('2100-01-01T12:00:00Z'))
    const despues = evaluar(campos, definiciones, HOY)

    expect(despues).toEqual(antes)
    expect(estadosPorCodigo(antes)).toEqual({
      'X-01': 'CUMPLE',
      'X-02': 'NO_CUMPLE',
    })
  })

  it('[RF-28] cada resultado guarda una copia de la regla, que no cambia si la regla se modifica', () => {
    const definicion = regla('X-01', 'motivo', { severidad: 'RECOMENDADA' })
    const { resultados } = evaluar({}, [definicion], HOY)

    Object.assign(definicion, {
      codigo: 'X-99',
      etiqueta: 'Otra etiqueta',
      campoClave: 'otro',
      plantillaPregunta: '¿Otra pregunta?',
      severidad: 'OBLIGATORIA',
    })

    expect(resultados).toEqual([
      {
        reglaCodigo: 'X-01',
        reglaEtiqueta: 'Etiqueta de X-01',
        campoClave: 'motivo',
        pregunta: '¿Pregunta de X-01?',
        severidad: 'RECOMENDADA',
        estado: 'NO_CUMPLE',
        detalle: null,
      },
    ])
  })
})

describe('motor a través de la interfaz de reglas', () => {
  it('[RF-25] analizar toma las reglas y la versión de la fuente que reciba', async () => {
    const fuente = new FuenteEnMemoria([
      regla('X-01', 'a'),
      regla('X-02', 'b', { tipoPeticion: 'INCIDENCIA' }),
    ])

    const analisis = await analizar(fuente, 'CAMBIO', { a: VALIDO }, HOY)

    expect(estadosPorCodigo(analisis)).toEqual({ 'X-01': 'CUMPLE' })
    expect(analisis.puntuacion).toBe(100)
    expect(analisis.versionCatalogo).toBe('version-en-memoria')
  })

  it('[RF-25] el motor da el mismo resultado con una fuente en memoria que con la de configuración', async () => {
    const configuracion = new FuenteReglasConfiguracion()
    const memoria = new FuenteEnMemoria(
      structuredClone(await configuracion.reglasDe('CAMBIO')),
    )

    const desdeConfiguracion = await analizar(
      configuracion,
      'CAMBIO',
      VERSION_2,
      HOY,
    )
    const desdeMemoria = await analizar(memoria, 'CAMBIO', VERSION_2, HOY)

    expect(desdeConfiguracion.puntuacion).toBe(67)
    expect({ ...desdeMemoria, versionCatalogo: '' }).toEqual({
      ...desdeConfiguracion,
      versionCatalogo: '',
    })
  })
})
