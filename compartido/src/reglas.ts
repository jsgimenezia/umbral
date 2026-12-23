import { z } from 'zod'

/** Reglas y resultados de su evaluación (docs/producto.md, 6.4, 6.5 y 9). */
export const esquemaTipoPeticion = z.enum(['INCIDENCIA', 'CAMBIO'])

export const esquemaTipoComprobacion = z.enum([
  'TEXTO',
  'CIFRA',
  'FECHA_ABSOLUTA',
  'ENLACE',
  'OPCION',
])

export const esquemaSeveridad = z.enum(['OBLIGATORIA', 'RECOMENDADA'])

export const esquemaEstadoResultado = z.enum([
  'CUMPLE',
  'NO_CUMPLE',
  'NO_APLICA',
])

export const esquemaDefinicionRegla = z.object({
  codigo: z.string(),
  tipoPeticion: esquemaTipoPeticion,
  etiqueta: z.string(),
  campoClave: z.string(),
  tipoComprobacion: esquemaTipoComprobacion,
  opciones: z
    .array(z.object({ valor: z.string(), etiqueta: z.string() }))
    .optional(),
  aplicaSi: z.object({ campoClave: z.string(), igualA: z.string() }).optional(),
  noFutura: z.boolean().optional(),
  minCaracteres: z.number().int().optional(),
  plantillaPregunta: z.string(),
  severidad: esquemaSeveridad,
})

export const esquemaResultadoRegla = z.object({
  reglaCodigo: z.string(),
  reglaEtiqueta: z.string(),
  campoClave: z.string(),
  pregunta: z.string(),
  severidad: esquemaSeveridad,
  estado: esquemaEstadoResultado,
  // producto.md no define su contenido: en el MVP es siempre null (en P2, columna nullable).
  detalle: z.string().nullable(),
})

export const esquemaAvisoTerminoVago = z.object({
  campoClave: z.string(),
  terminos: z.array(z.string()),
})

const esquemaRecuento = z.object({
  cumplidas: z.number().int(),
  aplicables: z.number().int(),
})

export const esquemaAnalisis = z.object({
  resultados: z.array(esquemaResultadoRegla),
  puntuacion: z.number().int(),
  completa: z.boolean(),
  obligatorias: esquemaRecuento,
  recomendadas: esquemaRecuento,
  avisos: z.array(esquemaAvisoTerminoVago),
})

export type TipoPeticion = z.infer<typeof esquemaTipoPeticion>
export type TipoComprobacion = z.infer<typeof esquemaTipoComprobacion>
export type Severidad = z.infer<typeof esquemaSeveridad>
export type EstadoResultado = z.infer<typeof esquemaEstadoResultado>
export type DefinicionRegla = z.infer<typeof esquemaDefinicionRegla>
export type ResultadoRegla = z.infer<typeof esquemaResultadoRegla>
export type AvisoTerminoVago = z.infer<typeof esquemaAvisoTerminoVago>
export type Analisis = z.infer<typeof esquemaAnalisis>
