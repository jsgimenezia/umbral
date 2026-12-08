import { defineConfig } from 'prisma/config'

// Prisma 7 no carga `.env` por su cuenta. En local se lee `backend/.env` si existe; en CI y
// en los tests de integración la URL llega ya en el entorno.
try {
  process.loadEnvFile('.env')
} catch {
  // Sin `.env`: se usa el entorno tal cual.
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env['DATABASE_URL'],
  },
})
