import { z } from 'zod'

/**
 * Respuesta del endpoint técnico `GET /v1/salud`. No es un requisito del producto: sirve
 * para comprobar que la API responde y llega a la base de datos (healthcheck de Compose,
 * proxy de entrada y prueba del entorno de tests).
 */
export const esquemaSalud = z.object({
  estado: z.literal('ok'),
})

export type Salud = z.infer<typeof esquemaSalud>
