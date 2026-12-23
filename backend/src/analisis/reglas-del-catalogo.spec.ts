import type { DefinicionRegla } from '@umbral/compartido'
import { CATALOGO_POR_DEFECTO } from '../reglas/catalogo-por-defecto.js'
import { evaluar } from './motor.js'

const HOY = '2026-12-23'

interface Ejemplos {
  cumple: string[]
  noCumple: string[]
  /** Otros campos necesarios para que la regla aplique. */
  contexto?: Record<string, string>
  /** Contextos en los que la regla no aplica. */
  noAplica?: Record<string, string>[]
}

/** La definición del catálogo es la del documento y el motor la evalúa como se espera. */
function comprobar(esperada: DefinicionRegla, ejemplos: Ejemplos) {
  const definicion = CATALOGO_POR_DEFECTO.find(
    (r) => r.codigo === esperada.codigo,
  )
  expect(definicion).toEqual(esperada)

  const resultado = (campos: Record<string, string>) =>
    evaluar(campos, [definicion as DefinicionRegla], HOY).resultados[0]
  const con = (valor: string, contexto = ejemplos.contexto) =>
    resultado({ ...contexto, [esperada.campoClave]: valor })

  for (const valor of ejemplos.cumple) {
    expect([valor, con(valor)?.estado]).toEqual([valor, 'CUMPLE'])
  }
  for (const valor of ['', ...ejemplos.noCumple]) {
    expect([valor, con(valor)?.estado]).toEqual([valor, 'NO_CUMPLE'])
    expect(con(valor)?.pregunta).toBe(esperada.plantillaPregunta)
  }
  for (const contexto of ejemplos.noAplica ?? []) {
    expect(con(ejemplos.cumple[0] as string, contexto)?.estado).toBe(
      'NO_APLICA',
    )
  }
}

describe('reglas de «Incidencia o anomalía»', () => {
  it('[RI-01] observacion: texto obligatorio', () => {
    comprobar(
      {
        codigo: 'RI-01',
        tipoPeticion: 'INCIDENCIA',
        etiqueta:
          'Qué se observa: la métrica y el paso, la pantalla o la zona afectada',
        campoClave: 'observacion',
        tipoComprobacion: 'TEXTO',
        minCaracteres: 10,
        plantillaPregunta:
          '¿Qué estás observando exactamente? Indica la métrica o el comportamiento y en qué paso, pantalla o zona del producto ocurre.',
        severidad: 'OBLIGATORIA',
      },
      {
        cumple: ['La tasa de conversión baja en el pago'],
        noCumple: ['Baja'],
      },
    )
  })

  it('[RI-02] valor_actual: cifra obligatoria', () => {
    comprobar(
      {
        codigo: 'RI-02',
        tipoPeticion: 'INCIDENCIA',
        etiqueta: 'Valor actual de la métrica',
        campoClave: 'valor_actual',
        tipoComprobacion: 'CIFRA',
        plantillaPregunta:
          '¿Cuál es el valor actual de la métrica? Escríbelo con cifras y su unidad. Si no hay una métrica, indica una cifra aproximada del impacto, por ejemplo cuántos casos o cuántos usuarios.',
        severidad: 'OBLIGATORIA',
      },
      { cumple: ['12 %'], noCumple: ['muy bajo'] },
    )
  })

  it('[RI-03] valor_referencia: cifra obligatoria', () => {
    comprobar(
      {
        codigo: 'RI-03',
        tipoPeticion: 'INCIDENCIA',
        etiqueta: 'Valor de referencia de la métrica',
        campoClave: 'valor_referencia',
        tipoComprobacion: 'CIFRA',
        plantillaPregunta:
          '¿Cuál era el valor normal de esa métrica antes del problema? Escríbelo con cifras y su unidad, para poder compararlo con el valor actual.',
        severidad: 'OBLIGATORIA',
      },
      { cumple: ['18,5 %'], noCumple: ['bastante más alto'] },
    )
  })

  it('[RI-04] fecha_inicio: fecha absoluta no futura obligatoria', () => {
    comprobar(
      {
        codigo: 'RI-04',
        tipoPeticion: 'INCIDENCIA',
        etiqueta: 'Fecha de inicio',
        campoClave: 'fecha_inicio',
        tipoComprobacion: 'FECHA_ABSOLUTA',
        noFutura: true,
        plantillaPregunta:
          '¿Desde qué fecha ocurre? Escribe una fecha concreta (AAAA-MM-DD o DD/MM/AAAA), no «ayer» ni «la semana pasada». No puede ser posterior a hoy.',
        severidad: 'OBLIGATORIA',
      },
      {
        cumple: ['2026-12-20', '2026-12-23'],
        noCumple: ['ayer', '2026-12-24'],
      },
    )
  })

  it('[RI-05] continua: opción obligatoria', () => {
    comprobar(
      {
        codigo: 'RI-05',
        tipoPeticion: 'INCIDENCIA',
        etiqueta: '¿Continúa?',
        campoClave: 'continua',
        tipoComprobacion: 'OPCION',
        opciones: [
          { valor: 'SI', etiqueta: 'Sí' },
          { valor: 'NO', etiqueta: 'No' },
          { valor: 'DESCONOCIDO', etiqueta: 'Se desconoce' },
        ],
        plantillaPregunta: '¿El problema continúa en este momento?',
        severidad: 'OBLIGATORIA',
      },
      { cumple: ['SI', 'NO', 'DESCONOCIDO'], noCumple: ['Se desconoce'] },
    )
  })

  it('[RI-06] comparativa: texto obligatorio', () => {
    comprobar(
      {
        codigo: 'RI-06',
        tipoPeticion: 'INCIDENCIA',
        etiqueta: 'Comparativa con días o periodos anteriores',
        campoClave: 'comparativa',
        tipoComprobacion: 'TEXTO',
        minCaracteres: 10,
        plantillaPregunta:
          '¿Cómo se compara con días o periodos anteriores? Indica cuánto ha cambiado respecto a un periodo normal, con cifras si las tienes.',
        severidad: 'OBLIGATORIA',
      },
      {
        cumple: ['Un tercio menos que la semana anterior'],
        noCumple: ['Baja'],
      },
    )
  })

  it('[RI-07] cambios_periodo: texto obligatorio', () => {
    comprobar(
      {
        codigo: 'RI-07',
        tipoPeticion: 'INCIDENCIA',
        etiqueta:
          'Cambios o eventos en el periodo (despliegues, cambios de configuración, eventos externos), o indicación de que se desconoce',
        campoClave: 'cambios_periodo',
        tipoComprobacion: 'TEXTO',
        minCaracteres: 10,
        plantillaPregunta:
          '¿Hubo cambios o eventos en ese periodo, como despliegues, cambios de configuración o eventos externos? Si no hubo ninguno, escribe «No hubo cambios conocidos»; si no lo sabes, escribe «Se desconoce».',
        severidad: 'OBLIGATORIA',
      },
      {
        cumple: ['No hubo cambios conocidos', 'Se desconoce'],
        noCumple: ['No'],
      },
    )
  })

  it('[RI-08] alcance: texto obligatorio', () => {
    comprobar(
      {
        codigo: 'RI-08',
        tipoPeticion: 'INCIDENCIA',
        etiqueta:
          'Alcance: producto, área o grupo de usuarios afectado, y plataforma o dispositivo si procede',
        campoClave: 'alcance',
        tipoComprobacion: 'TEXTO',
        minCaracteres: 10,
        plantillaPregunta:
          '¿Qué producto, área o grupo de usuarios está afectado? Indica también la plataforma o el dispositivo si procede, por ejemplo web, móvil o una versión concreta.',
        severidad: 'OBLIGATORIA',
      },
      { cumple: ['Usuarios de la versión móvil'], noCumple: ['Móvil'] },
    )
  })

  it('[RI-09] resultado_esperado: opción obligatoria', () => {
    comprobar(
      {
        codigo: 'RI-09',
        tipoPeticion: 'INCIDENCIA',
        etiqueta: 'Qué se espera',
        campoClave: 'resultado_esperado',
        tipoComprobacion: 'OPCION',
        opciones: [
          { valor: 'INVESTIGAR', etiqueta: 'Investigar la causa' },
          { valor: 'CORREGIR', etiqueta: 'Corregir el problema' },
          { valor: 'INFORMAR', etiqueta: 'Solo informar' },
        ],
        plantillaPregunta:
          '¿Qué esperas del equipo: investigar la causa, corregir el problema o solo informar?',
        severidad: 'OBLIGATORIA',
      },
      {
        cumple: ['INVESTIGAR', 'CORREGIR', 'INFORMAR'],
        noCumple: ['Investigar la causa'],
      },
    )
  })

  it('[RI-10] detectado_por: texto recomendado', () => {
    comprobar(
      {
        codigo: 'RI-10',
        tipoPeticion: 'INCIDENCIA',
        etiqueta: 'Quién lo detectó y cómo contactarle',
        campoClave: 'detectado_por',
        tipoComprobacion: 'TEXTO',
        minCaracteres: 10,
        plantillaPregunta:
          '¿Quién lo detectó y cómo se le puede contactar? Indica el nombre o el equipo y un medio de contacto.',
        severidad: 'RECOMENDADA',
      },
      {
        cumple: ['Equipo de soporte, por su canal interno'],
        noCumple: ['Soporte'],
      },
    )
  })

  it('[RI-11] urgencia: texto recomendado', () => {
    comprobar(
      {
        codigo: 'RI-11',
        tipoPeticion: 'INCIDENCIA',
        etiqueta: 'Urgencia con su impacto',
        campoClave: 'urgencia',
        tipoComprobacion: 'TEXTO',
        minCaracteres: 10,
        plantillaPregunta:
          '¿Qué urgencia tiene y qué impacto supone esperar? Indica cuánto afecta y, si la hay, una fecha límite.',
        severidad: 'RECOMENDADA',
      },
      { cumple: ['Alta: afecta a las ventas diarias'], noCumple: ['Alta'] },
    )
  })

  it('[RI-12] enlace_datos: enlace recomendado', () => {
    comprobar(
      {
        codigo: 'RI-12',
        tipoPeticion: 'INCIDENCIA',
        etiqueta: 'Enlace a datos de apoyo',
        campoClave: 'enlace_datos',
        tipoComprobacion: 'ENLACE',
        plantillaPregunta:
          '¿Hay un enlace a datos de apoyo, como un panel, una gráfica o un informe? Debe empezar por http:// o https://.',
        severidad: 'RECOMENDADA',
      },
      {
        cumple: ['https://datos.example/panel'],
        noCumple: ['el panel de conversión'],
      },
    )
  })
})

describe('reglas de «Cambio o mejora»', () => {
  it('[RC-01] comportamiento_actual: texto obligatorio', () => {
    comprobar(
      {
        codigo: 'RC-01',
        tipoPeticion: 'CAMBIO',
        etiqueta: 'Comportamiento actual descrito',
        campoClave: 'comportamiento_actual',
        tipoComprobacion: 'TEXTO',
        minCaracteres: 10,
        plantillaPregunta:
          '¿Cómo funciona hoy lo que quieres cambiar? Descríbelo tal como lo ve quien lo usa.',
        severidad: 'OBLIGATORIA',
      },
      {
        cumple: ['Hay dos botones principales al iniciar sesión'],
        noCumple: ['Dos'],
      },
    )
  })

  it('[RC-02] comportamiento_deseado: texto obligatorio', () => {
    comprobar(
      {
        codigo: 'RC-02',
        tipoPeticion: 'CAMBIO',
        etiqueta: 'Comportamiento deseado descrito: qué hacer exactamente',
        campoClave: 'comportamiento_deseado',
        tipoComprobacion: 'TEXTO',
        minCaracteres: 10,
        plantillaPregunta:
          '¿Qué quieres que haga exactamente después del cambio? Describe el resultado concreto, no solo «mejorar».',
        severidad: 'OBLIGATORIA',
      },
      {
        cumple: ['El botón sin contraseña pasa a ser secundario'],
        noCumple: ['Cambiarlo'],
      },
    )
  })

  it('[RC-03] actor: texto obligatorio', () => {
    comprobar(
      {
        codigo: 'RC-03',
        tipoPeticion: 'CAMBIO',
        etiqueta:
          'Quién lo necesita o a quién afecta (rol o grupo de usuarios)',
        campoClave: 'actor',
        tipoComprobacion: 'TEXTO',
        minCaracteres: 10,
        plantillaPregunta:
          '¿Quién lo necesita o a quién afecta? Indica el rol o el grupo de usuarios.',
        severidad: 'OBLIGATORIA',
      },
      {
        cumple: ['Usuarios que no recuerdan su contraseña'],
        noCumple: ['Todos'],
      },
    )
  })

  it('[RC-04] motivo: texto obligatorio', () => {
    comprobar(
      {
        codigo: 'RC-04',
        tipoPeticion: 'CAMBIO',
        etiqueta: 'Motivo de negocio',
        campoClave: 'motivo',
        tipoComprobacion: 'TEXTO',
        minCaracteres: 10,
        plantillaPregunta:
          '¿Por qué hace falta este cambio? Indica el motivo de negocio o el problema que resuelve.',
        severidad: 'OBLIGATORIA',
      },
      {
        cumple: ['Que más usuarios recuperen su contraseña'],
        noCumple: ['Ventas'],
      },
    )
  })

  it('[RC-05] tiene_metrica: opción obligatoria', () => {
    comprobar(
      {
        codigo: 'RC-05',
        tipoPeticion: 'CAMBIO',
        etiqueta: '¿Se puede medir el éxito con una cifra?',
        campoClave: 'tiene_metrica',
        tipoComprobacion: 'OPCION',
        opciones: [
          { valor: 'SI', etiqueta: 'Sí' },
          { valor: 'NO', etiqueta: 'No' },
        ],
        plantillaPregunta: '¿Se puede medir el éxito del cambio con una cifra?',
        severidad: 'OBLIGATORIA',
      },
      { cumple: ['SI', 'NO'], noCumple: ['Sí'] },
    )
  })

  it('[RC-06] metrica_exito: cifra obligatoria si tiene_metrica = SI', () => {
    comprobar(
      {
        codigo: 'RC-06',
        tipoPeticion: 'CAMBIO',
        etiqueta: 'Métrica de éxito con su cifra',
        campoClave: 'metrica_exito',
        tipoComprobacion: 'CIFRA',
        aplicaSi: { campoClave: 'tiene_metrica', igualA: 'SI' },
        plantillaPregunta:
          '¿Con qué cifra se medirá el éxito? Indica la métrica, el valor que se espera y el plazo, por ejemplo «+15 % en 30 días».',
        severidad: 'OBLIGATORIA',
      },
      {
        contexto: { tiene_metrica: 'SI' },
        cumple: ['+15 % en 30 días'],
        noCumple: ['más recuperaciones'],
        noAplica: [{ tiene_metrica: 'NO' }, { tiene_metrica: '' }],
      },
    )
  })

  it('[RC-07] motivo_sin_metrica: texto obligatorio si tiene_metrica = NO', () => {
    comprobar(
      {
        codigo: 'RC-07',
        tipoPeticion: 'CAMBIO',
        etiqueta: 'Motivo por el que no se puede medir',
        campoClave: 'motivo_sin_metrica',
        tipoComprobacion: 'TEXTO',
        minCaracteres: 10,
        aplicaSi: { campoClave: 'tiene_metrica', igualA: 'NO' },
        plantillaPregunta:
          '¿Por qué no se puede medir el éxito con una cifra? Explica el motivo en una frase.',
        severidad: 'OBLIGATORIA',
      },
      {
        contexto: { tiene_metrica: 'NO' },
        cumple: ['Es un cambio estético que no se puede medir'],
        noCumple: ['No'],
        noAplica: [{ tiene_metrica: 'SI' }, { tiene_metrica: '' }],
      },
    )
  })

  it('[RC-08] alcance: texto obligatorio', () => {
    comprobar(
      {
        codigo: 'RC-08',
        tipoPeticion: 'CAMBIO',
        etiqueta:
          'Alcance: productos, áreas o grupos de usuarios afectados, y plataformas si procede',
        campoClave: 'alcance',
        tipoComprobacion: 'TEXTO',
        minCaracteres: 10,
        plantillaPregunta:
          '¿Qué productos, áreas o grupos de usuarios afecta el cambio? Indica también las plataformas si procede.',
        severidad: 'OBLIGATORIA',
      },
      { cumple: ['Pantalla de acceso, web y móvil'], noCumple: ['Web'] },
    )
  })

  it('[RC-09] afecta_interfaz: opción obligatoria', () => {
    comprobar(
      {
        codigo: 'RC-09',
        tipoPeticion: 'CAMBIO',
        etiqueta: '¿Afecta a la interfaz?',
        campoClave: 'afecta_interfaz',
        tipoComprobacion: 'OPCION',
        opciones: [
          { valor: 'SI', etiqueta: 'Sí' },
          { valor: 'NO', etiqueta: 'No' },
        ],
        plantillaPregunta:
          '¿El cambio afecta a la interfaz, es decir, a lo que ve o toca el usuario?',
        severidad: 'OBLIGATORIA',
      },
      { cumple: ['SI', 'NO'], noCumple: ['Sí'] },
    )
  })

  it('[RC-10] referencia_diseno: enlace obligatorio si afecta_interfaz = SI', () => {
    comprobar(
      {
        codigo: 'RC-10',
        tipoPeticion: 'CAMBIO',
        etiqueta: 'Referencia de diseño (enlace)',
        campoClave: 'referencia_diseno',
        tipoComprobacion: 'ENLACE',
        aplicaSi: { campoClave: 'afecta_interfaz', igualA: 'SI' },
        plantillaPregunta:
          '¿Hay un diseño de referencia? Pega el enlace (http:// o https://) a la maqueta, al prototipo o a la captura.',
        severidad: 'OBLIGATORIA',
      },
      {
        contexto: { afecta_interfaz: 'SI' },
        cumple: ['https://diseno.example/login-v2'],
        noCumple: ['está en la carpeta compartida'],
        noAplica: [{ afecta_interfaz: 'NO' }, { afecta_interfaz: '' }],
      },
    )
  })

  it('[RC-11] urgencia: texto recomendado', () => {
    comprobar(
      {
        codigo: 'RC-11',
        tipoPeticion: 'CAMBIO',
        etiqueta: 'Urgencia o fecha, con justificación',
        campoClave: 'urgencia',
        tipoComprobacion: 'TEXTO',
        minCaracteres: 10,
        plantillaPregunta:
          '¿Hay urgencia o una fecha límite? Indica cuándo se necesita y por qué.',
        severidad: 'RECOMENDADA',
      },
      { cumple: ['Antes del 30-11-2026, por la campaña'], noCumple: ['Ya'] },
    )
  })
})
