import { Test } from '@nestjs/testing'
import { PrismaService } from '../prisma/prisma.service.js'
import { SaludController } from './salud.controller.js'

// Prueba del entorno de tests: Nest resuelve por inyección la dependencia del controlador,
// lo que exige que el transformador de Vitest conserve los metadatos de los decoradores.
describe('SaludController', () => {
  it('responde ok cuando la base de datos contesta', async () => {
    const prisma = { $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]) }
    const modulo = await Test.createTestingModule({
      controllers: [SaludController],
      providers: [{ provide: PrismaService, useValue: prisma }],
    }).compile()

    const respuesta = await modulo.get(SaludController).comprobar()

    expect(respuesta).toEqual({ estado: 'ok' })
    expect(prisma.$queryRaw).toHaveBeenCalledOnce()
  })
})
