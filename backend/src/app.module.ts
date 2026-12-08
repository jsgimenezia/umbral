import { Module } from '@nestjs/common'
import { PrismaModule } from './prisma/prisma.module.js'
import { SaludModule } from './salud/salud.module.js'

@Module({
  imports: [PrismaModule, SaludModule],
})
export class AppModule {}
