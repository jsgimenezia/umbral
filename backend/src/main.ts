import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module.js'
import { configurarApp } from './configurar-app.js'

try {
  process.loadEnvFile('.env')
} catch {
  // Sin `.env`: la configuración llega por el entorno (Docker, CI).
}

const app = configurarApp(await NestFactory.create(AppModule))
await app.listen(process.env['PORT'] ?? 3000)
