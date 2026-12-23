import type { DefinicionRegla } from '@umbral/compartido'
import { CATALOGO_POR_DEFECTO } from '../reglas/catalogo-por-defecto.js'
import { evaluar } from './motor.js'
import { avisosTerminosVagos } from './terminos-vagos.js'
import {
  TERMINOS_VAGOS,
  VALORES_RELLENO,
  VOCABULARIO_POR_DEFECTO,
} from './valores-por-defecto.js'

const HOY = '2026-12-23'

function regla(
  campoClave: string,
  cambios: Partial<DefinicionRegla> = {},
): DefinicionRegla {
  return {
    codigo: `X-${campoClave}`,
    tipoPeticion: 'CAMBIO',
    etiqueta: 'Regla de prueba',
    campoClave,
    tipoComprobacion: 'TEXTO',
    minCaracteres: 10,
    plantillaPregunta: '¿Pregunta de prueba?',
    severidad: 'OBLIGATORIA',
    ...cambios,
  }
}

/** Términos avisados en un único campo de texto. */
const terminosDe = (valor: string) =>
  avisosTerminosVagos({ a: valor }, [regla('a')]).flatMap((a) => a.terminos)

const reglasDeCambio = () =>
  CATALOGO_POR_DEFECTO.filter((r) => r.tipoPeticion === 'CAMBIO')

describe('términos vagos', () => {
  it('[RF-11] Se avisa de un término vago sin cifra en un campo de texto', () => {
    const comun = {
      comportamiento_actual: 'El listado se carga página a página',
    }

    const sinTermino = evaluar(
      { ...comun, urgencia: 'antes del cierre del trimestre' },
      reglasDeCambio(),
      HOY,
    )
    const conTermino = evaluar(
      { ...comun, urgencia: 'lo antes posible' },
      reglasDeCambio(),
      HOY,
    )

    expect(conTermino.avisos).toEqual([
      { campoClave: 'urgencia', terminos: ['lo antes posible'] },
    ])
    expect(sinTermino.avisos).toEqual([])
    expect(conTermino.puntuacion).toBe(sinTermino.puntuacion)
    // La urgencia es recomendada y no puntúa: se comparan también los estados (6.5 y 21.3).
    const estados = (analisis: typeof conTermino) =>
      analisis.resultados.map((r) => [r.reglaCodigo, r.estado])
    expect(estados(conTermino)).toEqual(estados(sinTermino))
    expect(estados(conTermino)).toContainEqual(['RC-11', 'CUMPLE'])
  })

  it('[RF-11] Un término vago acompañado de una cifra no se avisa', () => {
    const avisos = (urgencia: string) =>
      evaluar({ urgencia }, reglasDeCambio(), HOY).avisos

    expect(avisos('urgente, antes del 30-11-2026')).toEqual([])
    expect(avisos('urgente, antes del cierre')).toEqual([
      { campoClave: 'urgencia', terminos: ['urgente'] },
    ])
  })

  it('[RF-11] la cifra debe estar en el mismo campo que el término', () => {
    const avisos = avisosTerminosVagos(
      { a: 'hay que mejorar el listado', b: 'en un plazo de 30 días' },
      [regla('a'), regla('b')],
    )

    expect(avisos).toEqual([{ campoClave: 'a', terminos: ['mejorar'] }])
  })

  it('[RF-11] compara sin mayúsculas ni acentos y devuelve el término como está en el vocabulario', () => {
    expect(terminosDe('OPTIMIZACION del listado')).toEqual(['optimización'])
    expect(terminosDe('que vaya Rapido')).toEqual(['rápido'])
    expect(terminosDe('(Urgente).')).toEqual(['urgente'])
  })

  it('[RF-11] cuenta la palabra o expresión completa, no una subcadena', () => {
    expect(terminosDe('el talento del equipo')).toEqual([])
    expect(terminosDe('un desarreglo del listado')).toEqual([])
    expect(terminosDe('seguimos mejorando')).toEqual([])
    expect(terminosDe('lo antes que sea posible')).toEqual([])
    expect(terminosDe('antes posible')).toEqual([])
    expect(terminosDe('lo  antes\nposible')).toEqual(['lo antes posible'])
    expect(terminosDe('varias mejoras')).toEqual(['mejoras'])
  })

  // Regla acordada para P1: entre términos que se solapan solo se lista el más largo.
  it('[RF-11] si dos términos se solapan, solo se lista el más largo', () => {
    expect(terminosDe('que sea más rápido')).toEqual(['más rápido'])

    const separados = terminosDe('rápido de abrir y más rápido al guardar')
    expect(separados).toHaveLength(2)
    expect(separados).toEqual(expect.arrayContaining(['rápido', 'más rápido']))
  })

  it('[RF-11] da un aviso por campo, con cada término una sola vez', () => {
    const avisos = avisosTerminosVagos(
      { a: 'mejorar el alta y mejorar el acceso, que es lento' },
      [regla('a')],
    )

    expect(avisos).toHaveLength(1)
    expect(avisos[0]?.terminos).toHaveLength(2)
    expect(avisos[0]?.terminos).toEqual(
      expect.arrayContaining(['mejorar', 'lento']),
    )
  })

  it('[RF-11] solo avisa en los campos de tipo TEXTO', () => {
    const avisos = avisosTerminosVagos(
      { a: 'varios usuarios', b: 'varios usuarios', c: 'revisar el panel' },
      [
        regla('a'),
        regla('b', { tipoComprobacion: 'CIFRA' }),
        regla('c', { tipoComprobacion: 'ENLACE' }),
      ],
    )

    expect(avisos).toEqual([{ campoClave: 'a', terminos: ['varios'] }])
  })

  it('[RF-11] el campo de una regla «no aplica» no avisa', () => {
    const definiciones = [
      regla('motivo_sin_metrica', {
        aplicaSi: { campoClave: 'tiene_metrica', igualA: 'NO' },
      }),
    ]
    const avisos = (tieneMetrica: string) =>
      avisosTerminosVagos(
        {
          tiene_metrica: tieneMetrica,
          motivo_sin_metrica: 'solo es una mejora visual',
        },
        definiciones,
      )

    expect(avisos('SI')).toEqual([])
    expect(avisos('')).toEqual([])
    expect(avisos('NO')).toEqual([
      { campoClave: 'motivo_sin_metrica', terminos: ['mejora'] },
    ])
  })

  it('[RF-11] el vocabulario se puede sustituir', () => {
    const campos = { a: 'urgente, lo queremos pronto' }
    const esperado = [{ campoClave: 'a', terminos: ['pronto'] }]

    expect(avisosTerminosVagos(campos, [regla('a')], ['pronto'])).toEqual(
      esperado,
    )
    expect(
      evaluar(campos, [regla('a')], HOY, {
        ...VOCABULARIO_POR_DEFECTO,
        terminosVagos: ['pronto'],
      }).avisos,
    ).toEqual(esperado)
  })

  it('[RF-11] el vocabulario y la lista de relleno por defecto son los de 6.9', () => {
    expect([...TERMINOS_VAGOS].sort()).toEqual(
      [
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
      ].sort(),
    )
    expect([...VALORES_RELLENO].sort()).toEqual(
      ['n/a', 'na', '-', '.', '?', 'tbd', 'xxx', 'pendiente'].sort(),
    )
  })
})
