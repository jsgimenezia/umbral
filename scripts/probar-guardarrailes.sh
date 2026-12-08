#!/usr/bin/env bash
# Comprueba los guardarraíles con sus controles negativos: cada uno debe atrapar lo que se le
# planta y callar ante lo limpio. Si un guardarraíl dejara de atrapar, esto se pone en rojo.
#
# Los datos de prueba se montan aquí, por trozos, para que ningún fichero del repositorio
# contenga una clave o un correo completos y el modo árbol de secretos.sh no los encuentre.
set -uo pipefail

raiz=$(cd "$(dirname "$0")/.." && pwd)
secretos="$raiz/scripts/secretos.sh"
avisar="$raiz/scripts/avisar-tests-tocados.sh"
resumen="$raiz/scripts/resumen-tests.sh"
trabajo=$(mktemp -d)
trap 'rm -rf "$trabajo"' EXIT

fallos=0
total=0

# comprobar "título" esperado_de_salida comando...   (el texto de salida queda en $salida)
comprobar() {
  local titulo="$1" esperada="$2"
  shift 2
  total=$((total + 1))
  salida=$("$@" 2>&1)
  local real=$?
  if [[ "$real" -eq "$esperada" ]]; then
    echo "  ok   $titulo"
  else
    echo "  FALLA $titulo (salida $real, se esperaba $esperada)"
    echo "$salida" | sed 's/^/        /'
    fallos=$((fallos + 1))
  fi
}

# contiene "título" "texto"  — mira $salida de la última comprobación
contiene() {
  total=$((total + 1))
  if grep -qF -- "$2" <<<"$salida"; then
    echo "  ok   $1"
  else
    echo "  FALLA $1 (no aparece «$2»)"
    echo "$salida" | sed 's/^/        /'
    fallos=$((fallos + 1))
  fi
}

# no_contiene "título" "texto"
no_contiene() {
  total=$((total + 1))
  if grep -qF -- "$2" <<<"$salida"; then
    echo "  FALLA $1 (aparece «$2»)"
    echo "$salida" | sed 's/^/        /'
    fallos=$((fallos + 1))
  else
    echo "  ok   $1"
  fi
}

# diff_con <fichero> <línea añadida>: un diff unificado mínimo de un fichero nuevo.
diff_con() {
  printf 'diff --git a/%s b/%s\nnew file mode 100644\n--- /dev/null\n+++ b/%s\n@@ -0,0 +1,2 @@\n+// línea de relleno\n+%s\n' \
    "$1" "$1" "$1" "$2"
}

relleno() { # relleno <carácter> <cuántos>
  printf "%${2}s" '' | tr ' ' "$1"
}

echo "secretos.sh --diff: claves con forma conocida"
claves=(
  "Anthropic|sk-ant-api03-$(relleno a 40)"
  "prefijo sk-|sk-$(relleno b 40)"
  "AWS|AKIA$(relleno A 16)"
  "GitHub|ghp_$(relleno c 36)"
  "GitHub granular|github_pat_$(relleno d 50)"
  "Google|AIza$(relleno e 35)"
  "Slack|xoxb-$(relleno 1 12)"
  "Stripe|sk_live_$(relleno f 24)"
  "clave privada|-----BEGIN RSA ""PRIVATE KEY-----"
  "JWT|eyJ$(relleno g 12).eyJ$(relleno h 12).$(relleno i 12)"
  "literal asignado|const apiKey = '$(relleno j 24)'"
)
for entrada in "${claves[@]}"; do
  nombre="${entrada%%|*}"
  valor="${entrada#*|}"
  comprobar "atrapa la clave de $nombre" 1 "$secretos" --diff < <(diff_con 'backend/src/ejemplo.ts' "$valor")
  contiene "señala fichero y línea de la clave de $nombre" 'backend/src/ejemplo.ts:2:'
  # El secreto no debe imprimirse entero.
  no_contiene "no imprime entera la clave de $nombre" "$valor"
done

echo "secretos.sh --diff: controles positivos (lo limpio pasa)"
comprobar "texto sin secretos" 0 "$secretos" --diff < <(diff_con 'backend/src/ejemplo.ts' 'const saludo = "hola"')
comprobar "palabra con 'sk-' dentro (task-…) no es una clave" 0 "$secretos" --diff \
  < <(diff_con 'docs/nota.md' "task-$(relleno a 12)-$(relleno b 12)-$(relleno c 12)")
comprobar "la clave de IA leída del entorno no es un literal" 0 "$secretos" --diff \
  < <(diff_con 'backend/src/ia.ts' "const clave = process.env['ANTHROPIC_API_KEY']")

echo "secretos.sh --diff: correos"
correo_real="persona@"
correo_real+="empresa.com"
correo_demo="soporte@"
correo_demo+="ejemplo.example"
comprobar "atrapa un correo fuera de .example" 1 "$secretos" --diff < <(diff_con 'docs/nota.md' "Escribir a $correo_real")
comprobar "admite un correo .example" 0 "$secretos" --diff < <(diff_con 'docs/nota.md' "Escribir a $correo_demo")
comprobar "un paquete con versión (vitest@5.1.2) no es un correo" 0 "$secretos" --diff \
  < <(diff_con 'docs/nota.md' 'npm install vitest@5.1.2')

echo "secretos.sh --diff: ficheros de entorno"
comprobar "atrapa un .env" 1 "$secretos" --diff < <(diff_con 'backend/.env' 'PUERTO=3000')
comprobar "atrapa un .env.local" 1 "$secretos" --diff < <(diff_con '.env.local' 'PUERTO=3000')
comprobar "admite .env.example" 0 "$secretos" --diff < <(diff_con 'backend/.env.example' 'PUERTO=3000')

echo "secretos.sh --arbol: carpeta de prueba fuera de git"
mkdir -p "$trabajo/arbol-limpio" "$trabajo/arbol-sucio"
echo 'const saludo = "hola"' >"$trabajo/arbol-limpio/a.ts"
echo "const clave = 'sk-ant-api03-$(relleno a 40)'" >"$trabajo/arbol-sucio/a.ts"
comprobar "árbol limpio" 0 "$secretos" --arbol "$trabajo/arbol-limpio"
comprobar "árbol con una clave plantada" 1 "$secretos" --arbol "$trabajo/arbol-sucio"
contiene "señala el fichero del árbol" 'a.ts:1:'

echo "avisar-tests-tocados.sh"
aviso() { printf '%b' "$1" | "$avisar"; }
comprobar "avisa al modificar un test ya commiteado" 0 aviso 'M\tbackend/test/salud.int.spec.ts\n'
contiene "nombra el test modificado" 'backend/test/salud.int.spec.ts'
comprobar "avisa al borrar un test" 0 aviso 'D\tbackend/src/motor/reglas.spec.ts\n'
contiene "nombra el test borrado" 'backend/src/motor/reglas.spec.ts'
comprobar "avisa al renombrar un test (por la ruta antigua)" 0 aviso 'R087\tfrontend/src/a.test.tsx\tfrontend/src/b.test.tsx\n'
contiene "nombra la ruta antigua" 'frontend/src/a.test.tsx'
comprobar "no avisa de un test nuevo (control positivo)" 0 aviso 'A\tbackend/test/nuevo.int.spec.ts\n'
no_contiene "silencio ante un test nuevo" 'AVISO'
comprobar "no avisa al modificar código que no es un test" 0 aviso 'M\tbackend/src/main.ts\n'
no_contiene "silencio ante código de producción" 'AVISO'

echo "resumen-tests.sh"
# En GitHub Actions GITHUB_STEP_SUMMARY existe y la salida iría al resumen de la ejecución:
# se fija a la salida estándar para que el resultado sea el mismo en local y en CI.
resumir() { GITHUB_STEP_SUMMARY=/dev/stdout "$resumen" "$@"; }
printf '{"numTotalTests":7,"numPassedTests":5,"numFailedTests":2,"numPendingTests":0}' >"$trabajo/informe.json"
comprobar "resume un informe real" 0 resumir "Unitarios" "$trabajo/informe.json"
contiene "da el recuento de tests" '7 tests, 5 pasan, 2 fallan'
comprobar "sin informe lo dice y no falla" 0 resumir "Unitarios" "$trabajo/no-existe.json"
contiene "dice que no hay informe" 'sin informe'

echo "ci.yml: acciones fijadas a SHA completo"
acciones_sin_fijar() { # lee un YAML y lista las líneas «uses:» que no apuntan a 40 hexadecimales
  grep -E '^[[:space:]]*-?[[:space:]]*uses:' | grep -vE 'uses:[[:space:]]*[^@[:space:]]+@[0-9a-f]{40}([[:space:]]|$)' || true
}
sin_fijar_en_ci() {
  local flujo="$raiz/.github/workflows/ci.yml" sal
  # Si el fichero no existe o no usa acciones, no hay nada que comprobar y eso es un fallo, no un verde.
  grep -qE '^[[:space:]]*-?[[:space:]]*uses:' "$flujo" || return 1
  sal=$(acciones_sin_fijar <"$flujo")
  [[ -z "$sal" ]]
}
comprobar "todas las acciones de ci.yml llevan SHA completo" 0 sin_fijar_en_ci
sal_mala=$(printf '      - uses: actions/checkout@v4\n' | acciones_sin_fijar)
total=$((total + 1))
if [[ -n "$sal_mala" ]]; then
  echo "  ok   atrapa una acción fijada solo por etiqueta (control negativo)"
else
  echo "  FALLA no atrapa una acción fijada solo por etiqueta"
  fallos=$((fallos + 1))
fi

echo
if ((fallos > 0)); then
  echo "probar-guardarrailes: $fallos de $total comprobaciones fallan."
  exit 1
fi
echo "probar-guardarrailes: $total comprobaciones en verde."
