import { Module } from '@nestjs/common'
import { PrismaModule } from './prisma/prisma.module.js'
import { ReglasModule } from './reglas/reglas.module.js'
import { SaludModule } from './salud/salud.module.js'

@Module({
  imports: [PrismaModule, ReglasModule, SaludModule],
})
export class AppModule {}
