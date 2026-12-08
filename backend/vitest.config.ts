import { defineConfig } from 'vitest/config'

// Base de pruebas de Docker Compose (make db-up). En CI se sobrescribe con TEST_DATABASE_URL.
const urlBaseDePruebas =
  process.env['TEST_DATABASE_URL'] ??
  'postgresql://umbral:umbral@127.0.0.1:54321/umbral_test'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.spec.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: ['test/**/*.int.spec.ts'],
          // Los ficheros comparten la base de pruebas: uno cada vez.
          fileParallelism: false,
          env: { DATABASE_URL: urlBaseDePruebas },
          globalSetup: ['test/preparar-base-de-pruebas.ts'],
        },
      },
    ],
  },
})
