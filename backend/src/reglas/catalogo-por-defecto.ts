import type { DefinicionRegla } from '@umbral/compartido'

const SI_NO = [
  { valor: 'SI', etiqueta: 'Sí' },
  { valor: 'NO', etiqueta: 'No' },
]

/**
 * Catálogo por defecto, común a todos los equipos (docs/producto.md, 6.2, 6.3 y 6.10). Los códigos
 * y las claves de campo son estables: nunca se renombran ni se reutilizan (6.4.14).
 * `minCaracteres` se escribe en cada regla TEXTO para que su valor entre en la versión del catálogo.
 */
export const CATALOGO_POR_DEFECTO: readonly DefinicionRegla[] = [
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
    codigo: 'RI-02',
    tipoPeticion: 'INCIDENCIA',
    etiqueta: 'Valor actual de la métrica',
    campoClave: 'valor_actual',
    tipoComprobacion: 'CIFRA',
    plantillaPregunta:
      '¿Cuál es el valor actual de la métrica? Escríbelo con cifras y su unidad. Si no hay una métrica, indica una cifra aproximada del impacto, por ejemplo cuántos casos o cuántos usuarios.',
    severidad: 'OBLIGATORIA',
  },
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
    codigo: 'RI-05',
    tipoPeticion: 'INCIDENCIA',
    etiqueta: '¿Continúa?',
    campoClave: 'continua',
    tipoComprobacion: 'OPCION',
    opciones: [...SI_NO, { valor: 'DESCONOCIDO', etiqueta: 'Se desconoce' }],
    plantillaPregunta: '¿El problema continúa en este momento?',
    severidad: 'OBLIGATORIA',
  },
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
    codigo: 'RC-03',
    tipoPeticion: 'CAMBIO',
    etiqueta: 'Quién lo necesita o a quién afecta (rol o grupo de usuarios)',
    campoClave: 'actor',
    tipoComprobacion: 'TEXTO',
    minCaracteres: 10,
    plantillaPregunta:
      '¿Quién lo necesita o a quién afecta? Indica el rol o el grupo de usuarios.',
    severidad: 'OBLIGATORIA',
  },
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
    codigo: 'RC-05',
    tipoPeticion: 'CAMBIO',
    etiqueta: '¿Se puede medir el éxito con una cifra?',
    campoClave: 'tiene_metrica',
    tipoComprobacion: 'OPCION',
    opciones: SI_NO,
    plantillaPregunta: '¿Se puede medir el éxito del cambio con una cifra?',
    severidad: 'OBLIGATORIA',
  },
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
  {
    codigo: 'RC-09',
    tipoPeticion: 'CAMBIO',
    etiqueta: '¿Afecta a la interfaz?',
    campoClave: 'afecta_interfaz',
    tipoComprobacion: 'OPCION',
    opciones: SI_NO,
    plantillaPregunta:
      '¿El cambio afecta a la interfaz, es decir, a lo que ve o toca el usuario?',
    severidad: 'OBLIGATORIA',
  },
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
]
