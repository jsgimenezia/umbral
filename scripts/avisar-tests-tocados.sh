#!/usr/bin/env bash
# Avisa de los tests que ya estaban en HEAD y que el commit modifica, borra o renombra.
# Lee de la entrada estándar la salida de `git diff --cached --name-status`.
# Solo avisa: siempre sale con 0, porque a veces la disputa de un test es legítima.
set -euo pipefail

ES_UN_TEST='\.(spec|test)\.[cm]?[tj]sx?$'

avisos=()
while IFS=$'\t' read -r estado ruta _; do
  # M, D y R/C parten de un fichero que ya existía en HEAD; A (nuevo) no avisa.
  case "$estado" in
    M | D | R* | C*) ;;
    *) continue ;;
  esac
  [[ "$ruta" =~ $ES_UN_TEST ]] && avisos+=("$estado  $ruta")
done

if ((${#avisos[@]} > 0)); then
  {
    echo "AVISO: este commit toca tests que ya estaban commiteados:"
    printf '  %s\n' "${avisos[@]}"
    echo "Tras el commit en rojo no se tocan tests, salvo disputa aceptada (docs/plan-entrega-2.md, sección 4)."
  } >&2
fi
