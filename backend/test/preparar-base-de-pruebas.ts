import { execFileSync } from 'node:child_process'

/**
 * Antes de los tests de integración, aplica las migraciones pendientes a la base de pruebas.
 * Nunca la borra: para empezar de cero está `make db-test-reset`.
 */
export default function prepararBaseDePruebas(): void {
  const url =
    process.env['TEST_DATABASE_URL'] ??
    'postgresql://umbral:umbral@127.0.0.1:54321/umbral_test'
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: url },
  })
}
