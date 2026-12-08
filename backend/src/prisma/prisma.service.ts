import { Injectable, type OnModuleDestroy } from '@nestjs/common'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client.js'

/** Cliente de Prisma compartido por toda la aplicación, conectado con el adaptador de PostgreSQL. */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    const connectionString = process.env['DATABASE_URL']
    if (!connectionString) {
      throw new Error(
        'Falta DATABASE_URL: copia backend/.env.example como backend/.env',
      )
    }
    super({ adapter: new PrismaPg({ connectionString }) })
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect()
  }
}
