import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'
import { configurarApp } from '../src/configurar-app.js'

// Prueba del entorno de integración: la aplicación entera, por HTTP, contra la base de pruebas.
describe('GET /v1/salud', () => {
  let app: INestApplication

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      imports: [AppModule],
    }).compile()
    app = configurarApp(modulo.createNestApplication())
    await app.init()
  })

  afterAll(async () => {
    await app.close()
  })

  it('responde 200 con estado ok tras consultar la base de datos', async () => {
    const respuesta = await request(app.getHttpServer()).get('/v1/salud')

    expect(respuesta.status).toBe(200)
    expect(respuesta.body).toEqual({ estado: 'ok' })
  })
})
