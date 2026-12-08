#!/usr/bin/env bash
# Busca secretos y datos personales antes de que entren en el repositorio.
#
#   scripts/secretos.sh --staged          cambios preparados (git diff --cached); lo usa el pre-commit
#   scripts/secretos.sh --arbol [carpeta] todos los ficheros de texto; lo usa el CI
#   scripts/secretos.sh --diff            un diff unificado leído de la entrada estándar
#
# Sale con 0 si no encuentra nada, con 1 si encuentra algo y con 2 si se usa mal.
# Nunca imprime el secreto entero: solo el principio, para poder localizarlo.
set -euo pipefail

# Claves con forma conocida: «tipo|expresión» (grep -E). Se añade una línea por forma nueva.
FORMAS_DE_CLAVE=(
  'clave de Anthropic|sk-ant-[A-Za-z0-9_-]{20,}'
  'clave con prefijo sk-|(^|[^A-Za-z0-9_])sk-[A-Za-z0-9_-]{32,}'
  'clave de acceso de AWS|AKIA[0-9A-Z]{16}'
  'token de GitHub|gh[pousr]_[A-Za-z0-9]{36,}'
  'token de GitHub (granular)|github_pat_[A-Za-z0-9_]{40,}'
  'clave de Google|AIza[0-9A-Za-z_-]{35}'
  'token de Slack|xox[baprs]-[A-Za-z0-9-]{10,}'
  'clave en vivo de Stripe|[sr]k_live_[A-Za-z0-9]{20,}'
  'clave privada|-----BEGIN [A-Z ]*PRIVATE KEY-----'
  'JWT|eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}'
  'literal asignado a una clave|([Aa][Pp][Ii][_-]?[Kk][Ee][Yy]|[Ss][Ee][Cc][Rr][Ee][Tt]|[Tt][Oo][Kk][Ee][Nn])["'"'"']?[[:space:]]*[:=][[:space:]]*["'"'"'][A-Za-z0-9/+_=-]{20,}["'"'"']'
)

# Un correo solo se admite si acaba en .example (dominio reservado, sección 13 de producto.md).
EXPRESION_CORREO='[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}'
DOMINIO_ADMITIDO='\.example$'

# Ficheros que no se revisan en modo árbol: lo generado por npm no es del repositorio.
EXCLUIDOS_DEL_ARBOL='(^|/)(package-lock\.json|node_modules/.*|\.git/.*)$'

uso() {
  sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//' >&2
  exit 2
}

# Convierte un diff unificado en registros «fichero<TAB>línea<TAB>texto» de las líneas añadidas.
# Para cada fichero emite además un registro con línea 0, para poder juzgar su nombre aunque esté vacío.
registros_de_diff() {
  awk '
    /^diff --git / {
      i = index($0, " b/")
      fichero = substr($0, i + 3)
      printf "%s\t0\t\n", fichero
      next
    }
    /^\+\+\+ / { next }
    /^@@ / {
      h = $3
      sub(/^\+/, "", h)
      sub(/,.*/, "", h)
      linea = h + 0
      next
    }
    /^\+/ {
      printf "%s\t%d\t%s\n", fichero, linea, substr($0, 2)
      linea++
    }
  '
}

listar_ficheros() {
  local carpeta="$1"
  if git -C "$carpeta" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    # Con -co entran también los ficheros nuevos que aún no se han preparado.
    git -C "$carpeta" ls-files -co --exclude-standard
  else
    (cd "$carpeta" && find . -type f -not -path './.git/*' -not -path '*/node_modules/*' | sed 's|^\./||')
  fi
}

registros_de_arbol() {
  local carpeta="$1" fichero
  while IFS= read -r fichero; do
    [[ "$fichero" =~ $EXCLUIDOS_DEL_ARBOL ]] && continue
    [[ -f "$carpeta/$fichero" ]] || continue
    # Los binarios no se leen.
    grep -Iq . "$carpeta/$fichero" 2>/dev/null || continue
    printf '%s\t0\t\n' "$fichero"
    awk -v f="$fichero" '{ printf "%s\t%d\t%s\n", f, NR, $0 }' "$carpeta/$fichero"
  done < <(listar_ficheros "$carpeta")
}

# Lee los registros de la entrada estándar, informa de lo encontrado y devuelve 1 si hay algo.
analizar() {
  local trabajo meta textos hallazgos=0
  trabajo=$(mktemp -d)
  cat >"$trabajo/registros"
  # Dos ficheros paralelos: la línea n de uno corresponde a la línea n del otro.
  meta="$trabajo/meta"
  textos="$trabajo/textos"
  cut -f1,2 "$trabajo/registros" >"$meta"
  cut -f3- "$trabajo/registros" >"$textos"

  informar() { # tipo, número de registro, extracto
    local fichero linea
    IFS=$'\t' read -r fichero linea < <(sed -n "${2}p" "$meta")
    printf '%s:%s: %s (%s…)\n' "$fichero" "$linea" "$1" "${3:0:6}"
    hallazgos=1
  }

  local forma tipo expresion n coincidencia
  for forma in "${FORMAS_DE_CLAVE[@]}"; do
    tipo="${forma%%|*}"
    expresion="${forma#*|}"
    while IFS=: read -r n coincidencia; do
      informar "$tipo" "$n" "$coincidencia"
    done < <(grep -noE -- "$expresion" "$textos" || true)
  done

  while IFS=: read -r n coincidencia; do
    informar "correo fuera de los dominios de demostración" "$n" "$coincidencia"
  done < <(grep -noE -- "$EXPRESION_CORREO" "$textos" | grep -viE -- "${DOMINIO_ADMITIDO}" || true)

  local fichero nombre
  while IFS= read -r fichero; do
    nombre="${fichero##*/}"
    if [[ "$nombre" =~ ^\.env(\..+)?$ && "$nombre" != ".env.example" ]]; then
      printf '%s:0: fichero de entorno que no debe versionarse (solo .env.example)\n' "$fichero"
      hallazgos=1
    fi
  done < <(cut -f1 "$meta" | sort -u)

  if ((hallazgos)); then
    echo "secretos.sh: hay datos que no deben entrar en el repositorio." >&2
  fi
  rm -rf "$trabajo"
  return "$hallazgos"
}

modo="${1:-}"
case "$modo" in
  --staged)
    git diff --cached --no-color --unified=0 --diff-filter=ACMR | registros_de_diff | analizar
    ;;
  --diff)
    registros_de_diff | analizar
    ;;
  --arbol)
    raiz="${2:-$(git rev-parse --show-toplevel)}"
    registros_de_arbol "$raiz" | analizar
    ;;
  *)
    uso
    ;;
esac
