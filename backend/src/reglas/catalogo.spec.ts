import { createHash } from 'node:crypto'
import { Test } from '@nestjs/testing'
import type { DefinicionRegla } from '@umbral/compartido'
import { CATALOGO_POR_DEFECTO } from './catalogo-por-defecto.js'
import { FuenteReglasConfiguracion } from './fuente-reglas-configuracion.js'
import { FUENTE_REGLAS, type FuenteReglas } from './fuente-reglas.js'
import { ReglasModule } from './reglas.module.js'
import { versionCatalogo } from './version-catalogo.js'

/**
 * Copia de los códigos y las claves (docs/producto.md, 6.4.14). Son estables: nunca se renombran
 * ni se reutilizan con otro significado. Aquí solo se añaden filas.
 */
const COPIA_ESTABLE = [
  ['RI-01', 'INCIDENCIA', 'observacion'],
  ['RI-02', 'INCIDENCIA', 'valor_actual'],
  ['RI-03', 'INCIDENCIA', 'valor_referencia'],
  ['RI-04', 'INCIDENCIA', 'fecha_inicio'],
  ['RI-05', 'INCIDENCIA', 'continua'],
  ['RI-06', 'INCIDENCIA', 'comparativa'],
  ['RI-07', 'INCIDENCIA', 'cambios_periodo'],
  ['RI-08', 'INCIDENCIA', 'alcance'],
  ['RI-09', 'INCIDENCIA', 'resultado_esperado'],
  ['RI-10', 'INCIDENCIA', 'detectado_por'],
  ['RI-11', 'INCIDENCIA', 'urgencia'],
  ['RI-12', 'INCIDENCIA', 'enlace_datos'],
  ['RC-01', 'CAMBIO', 'comportamiento_actual'],
  ['RC-02', 'CAMBIO', 'comportamiento_deseado'],
  ['RC-03', 'CAMBIO', 'actor'],
  ['RC-04', 'CAMBIO', 'motivo'],
  ['RC-05', 'CAMBIO', 'tiene_metrica'],
  ['RC-06', 'CAMBIO', 'metrica_exito'],
  ['RC-07', 'CAMBIO', 'motivo_sin_metrica'],
  ['RC-08', 'CAMBIO', 'alcance'],
  ['RC-09', 'CAMBIO', 'afecta_interfaz'],
  ['RC-10', 'CAMBIO', 'referencia_diseno'],
  ['RC-11', 'CAMBIO', 'urgencia'],
]

const porCodigo = (a: string[], b: string[]) =>
  String(a[0]).localeCompare(String(b[0]))

const PRIMERA: DefinicionRegla = {
  codigo: 'X-01',
  tipoPeticion: 'CAMBIO',
  etiqueta: 'Primera',
  campoClave: 'a',
  tipoComprobacion: 'OPCION',
  opciones: [
    { valor: 'SI', etiqueta: 'Sí' },
    { valor: 'NO', etiqueta: 'No' },
  ],
  plantillaPregunta: '¿Primera?',
  severidad: 'OBLIGATORIA',
}

const SEGUNDA: DefinicionRegla = {
  codigo: 'X-02',
  tipoPeticion: 'CAMBIO',
  etiqueta: 'Segunda',
  campoClave: 'b',
  tipoComprobacion: 'TEXTO',
  minCaracteres: 10,
  aplicaSi: { campoClave: 'a', igualA: 'SI' },
  plantillaPregunta: '¿Segunda?',
  severidad: 'RECOMENDADA',
}

describe('catálogo por defecto', () => {
  it('[RF-26] un solo catálogo con 12 reglas de incidencia y 11 de cambio', () => {
    const deTipo = (tipo: string) =>
      CATALOGO_POR_DEFECTO.filter((r) => r.tipoPeticion === tipo)

    expect(deTipo('INCIDENCIA')).toHaveLength(12)
    expect(deTipo('CAMBIO')).toHaveLength(11)
    expect(CATALOGO_POR_DEFECTO).toHaveLength(23)
  })

  it('[RF-25] los códigos son únicos, las claves lo son por tipo y ambos coinciden con la copia guardada', () => {
    const actual = CATALOGO_POR_DEFECTO.map((r) => [
      r.codigo,
      r.tipoPeticion,
      r.campoClave,
    ])
    const codigos = CATALOGO_POR_DEFECTO.map((r) => r.codigo)
    const claves = CATALOGO_POR_DEFECTO.map(
      (r) => `${r.tipoPeticion}/${r.campoClave}`,
    )

    expect([...actual].sort(porCodigo)).toEqual(
      [...COPIA_ESTABLE].sort(porCodigo),
    )
    expect(new Set(codigos).size).toBe(codigos.length)
    expect(new Set(claves).size).toBe(claves.length)
  })

  it('[RF-25] la fuente de configuración entrega solo las reglas del tipo pedido', async () => {
    const fuente = new FuenteReglasConfiguracion()

    for (const tipo of ['INCIDENCIA', 'CAMBIO'] as const) {
      expect(await fuente.reglasDe(tipo)).toEqual(
        CATALOGO_POR_DEFECTO.filter((r) => r.tipoPeticion === tipo),
      )
    }
  })

  it('[RF-25] el módulo entrega la fuente por su interfaz, con la versión del catálogo', async () => {
    const modulo = await Test.createTestingModule({
      imports: [ReglasModule],
    }).compile()
    const fuente = modulo.get<FuenteReglas>(FUENTE_REGLAS)

    expect(await fuente.reglasDe('CAMBIO')).toHaveLength(11)
    expect(await fuente.version()).toBe(versionCatalogo(CATALOGO_POR_DEFECTO))
  })
})

describe('versión del catálogo', () => {
  const version = versionCatalogo

  it('[RF-25] la versión es el SHA-256 del catálogo en forma canónica', () => {
    const canonico =
      '[{"campoClave":"a","codigo":"X-01","etiqueta":"Primera","opciones":[{"etiqueta":"Sí","valor":"SI"},{"etiqueta":"No","valor":"NO"}],"plantillaPregunta":"¿Primera?","severidad":"OBLIGATORIA","tipoComprobacion":"OPCION","tipoPeticion":"CAMBIO"},' +
      '{"aplicaSi":{"campoClave":"a","igualA":"SI"},"campoClave":"b","codigo":"X-02","etiqueta":"Segunda","minCaracteres":10,"plantillaPregunta":"¿Segunda?","severidad":"RECOMENDADA","tipoComprobacion":"TEXTO","tipoPeticion":"CAMBIO"}]'

    expect(version([PRIMERA, SEGUNDA])).toBe(
      createHash('sha256').update(canonico).digest('hex'),
    )
  })

  it('[RF-25] la versión no depende del orden de las reglas ni del de sus claves', () => {
    const conOtroOrden = Object.fromEntries(
      Object.entries(PRIMERA).reverse(),
    ) as DefinicionRegla

    expect(version([SEGUNDA, conOtroOrden])).toBe(version([PRIMERA, SEGUNDA]))
  })

  it('[RF-25] la versión cambia si cambia el catálogo', () => {
    const original = version([PRIMERA, SEGUNDA])
    const variantes = [
      [PRIMERA],
      [PRIMERA, { ...SEGUNDA, plantillaPregunta: '¿Otra?' }],
      [PRIMERA, { ...SEGUNDA, severidad: 'OBLIGATORIA' as const }],
      [PRIMERA, { ...SEGUNDA, minCaracteres: 5 }],
      [PRIMERA, { ...SEGUNDA, aplicaSi: { campoClave: 'a', igualA: 'NO' } }],
      [{ ...PRIMERA, opciones: [...PRIMERA.opciones!].reverse() }, SEGUNDA],
    ]

    for (const variante of variantes) {
      expect(version(variante)).not.toBe(original)
    }
  })
})
