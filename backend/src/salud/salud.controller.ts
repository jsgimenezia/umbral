import { Controller, Get } from '@nestjs/common'
import { esquemaSalud, type Salud } from '@umbral/compartido'
import { PrismaService } from '../prisma/prisma.service.js'

/**
 * Endpoint técnico, fuera de la API de producto (sección 10.4 de docs/producto.md): dice si la
 * API responde y llega a la base de datos. Lo usan el healthcheck de Compose y el proxy.
 */
@Controller('salud')
export class SaludController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async comprobar(): Promise<Salud> {
    await this.prisma.$queryRaw`SELECT 1`
    return esquemaSalud.parse({ estado: 'ok' })
  }
}
