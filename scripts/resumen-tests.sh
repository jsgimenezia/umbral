#!/usr/bin/env bash
# Añade al resumen de la ejecución de GitHub Actions el recuento de tests de un informe JSON de Vitest.
#   scripts/resumen-tests.sh "<título>" <informe.json>
# Fuera del CI escribe en la salida estándar. Si no hay informe, lo dice y no falla:
# el fallo ya lo da el paso que lanzó los tests.
set -euo pipefail

titulo="${1:?Falta el título}"
informe="${2:?Falta el informe JSON}"
destino="${GITHUB_STEP_SUMMARY:-/dev/stdout}"

if [[ ! -f "$informe" ]]; then
  echo "- **$titulo:** sin informe (los tests no llegaron a ejecutarse)" >>"$destino"
  exit 0
fi

jq -r --arg titulo "$titulo" '
  "- **\($titulo):** \(.numTotalTests) tests, \(.numPassedTests) pasan, \(.numFailedTests) fallan, \(.numPendingTests) omitidos"
' "$informe" >>"$destino"
