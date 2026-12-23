import { Module } from '@nestjs/common'
import { FUENTE_REGLAS } from './fuente-reglas.js'

@Module({
  providers: [
    {
      provide: FUENTE_REGLAS,
      useFactory: () => {
        throw new Error('no implementado')
      },
    },
  ],
  exports: [FUENTE_REGLAS],
})
export class ReglasModule {}
