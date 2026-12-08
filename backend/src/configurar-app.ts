import type { INestApplication } from '@nestjs/common'

/** Configuración común de la aplicación: la usan `main.ts` y los tests de integración. */
export function configurarApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix('v1')
  app.enableShutdownHooks()
  return app
}
