import type {
  Analisis,
  DefinicionRegla,
  ResultadoRegla,
  Severidad,
} from '@umbral/compartido'
import { aplica, cumple, valorDe } from './comprobaciones.js'
import { avisosTerminosVagos } from './terminos-vagos.js'
import {
  VOCABULARIO_POR_DEFECTO,
  type Vocabulario,
} from './valores-por-defecto.js'

/** Cumplidas y aplicables de una severidad; las «no aplica» no cuentan. */
function recuento(resultados: readonly ResultadoRegla[], severidad: Severidad) {
  const aplicables = resultados.filter(
    (r) => r.severidad === severidad && r.estado !== 'NO_APLICA',
  )
  return {
    cumplidas: aplicables.filter((r) => r.estado === 'CUMPLE').length,
    aplicables: aplicables.length,
  }
}

/**
 * Motor de reglas: función pura, sin red, reloj ni IA (docs/producto.md, 6.5 y 10.3).
 * `fechaReferencia` es un día AAAA-MM-DD.
 */
export function evaluar(
  campos: Readonly<Record<string, string>>,
  definiciones: readonly DefinicionRegla[],
  fechaReferencia: string,
  vocabulario: Vocabulario = VOCABULARIO_POR_DEFECTO,
): Analisis {
  const resultados = definiciones.map((definicion): ResultadoRegla => {
    const valor = valorDe(campos, definicion.campoClave)
    const estado = !aplica(definicion, campos)
      ? 'NO_APLICA'
      : valor !== '' &&
          cumple(definicion, valor, fechaReferencia, vocabulario.valoresRelleno)
        ? 'CUMPLE'
        : 'NO_CUMPLE'

    // Copia de la regla: el historial no cambia si la regla se modifica después (RF-28).
    return {
      reglaCodigo: definicion.codigo,
      reglaEtiqueta: definicion.etiqueta,
      campoClave: definicion.campoClave,
      pregunta: definicion.plantillaPregunta,
      severidad: definicion.severidad,
      estado,
      detalle: null,
    }
  })

  const obligatorias = recuento(resultados, 'OBLIGATORIA')

  return {
    resultados,
    puntuacion:
      obligatorias.aplicables === 0
        ? 100
        : Math.round((obligatorias.cumplidas * 100) / obligatorias.aplicables),
    // Sin ninguna obligatoria en «no cumple»: todas las aplicables se cumplen (RF-19).
    completa: obligatorias.cumplidas === obligatorias.aplicables,
    obligatorias,
    recomendadas: recuento(resultados, 'RECOMENDADA'),
    avisos: avisosTerminosVagos(
      campos,
      definiciones,
      vocabulario.terminosVagos,
    ),
  }
}
