import { Module } from '@nestjs/common'
import { FuenteReglasConfiguracion } from './fuente-reglas-configuracion.js'
import { FUENTE_REGLAS } from './fuente-reglas.js'

@Module({
  providers: [{ provide: FUENTE_REGLAS, useClass: FuenteReglasConfiguracion }],
  exports: [FUENTE_REGLAS],
})
export class ReglasModule {}
