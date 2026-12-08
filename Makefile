# Umbral — atajos de desarrollo. Se lanzan desde la raíz del repositorio.
# Requisitos: Node 24 (ver .nvmrc), npm, Docker con Compose y GNU Make.

SHELL := /bin/bash
.DEFAULT_GOAL := help

URL_DB_DESARROLLO := postgresql://umbral:umbral@127.0.0.1:54320/umbral
URL_DB_PRUEBAS    := postgresql://umbral:umbral@127.0.0.1:54321/umbral_test

.PHONY: help install env preparar db-up db-down db-test-reset migrate migracion \
        build lint typecheck test test-unit test-int dev-backend dev-frontend ci-local

# La ayuda sale de los comentarios `## ` de cada objetivo: no hay otra lista que mantener.
help: ## Muestra esta ayuda
	@grep -E '^[a-zA-Z0-9_-]+:.*## ' $(MAKEFILE_LIST) \
		| awk 'BEGIN { FS = ":.*## " }; { printf "  make %-15s %s\n", $$1, $$2 }'

install: ## Instala las dependencias de los tres paquetes
	npm install

env: ## Crea backend/.env a partir del ejemplo si no existe
	@if [ -f backend/.env ]; then echo "backend/.env ya existe, no se toca."; \
	else cp backend/.env.example backend/.env && echo "Creado backend/.env"; fi

# Lo que el typecheck, los tests y la construcción necesitan generado antes.
preparar: ## Compila el paquete compartido y genera el cliente de Prisma
	npm run build -w compartido
	npm exec -w backend -- prisma generate

db-up: ## Levanta las bases de desarrollo (54320) y de pruebas (54321)
	docker compose up -d --wait db db-test

db-down: ## Para las bases; la de desarrollo conserva sus datos
	docker compose down

# Recrea el contenedor de pruebas (tmpfs: se vacía) y aplica las migraciones.
# Solo puede tocar la base de pruebas: la URL está fija aquí.
db-test-reset: ## Vacía la base de pruebas y aplica las migraciones
	docker compose rm --stop --force db-test
	docker compose up -d --wait db-test
	DATABASE_URL=$(URL_DB_PRUEBAS) npm exec -w backend -- prisma migrate deploy

migrate: db-up ## Aplica las migraciones pendientes a las dos bases
	DATABASE_URL=$(URL_DB_DESARROLLO) npm exec -w backend -- prisma migrate deploy
	DATABASE_URL=$(URL_DB_PRUEBAS) npm exec -w backend -- prisma migrate deploy

migracion: db-up ## Crea una migración en desarrollo: make migracion NOMBRE=<nombre> [SOLO_CREAR=1]
	@test -n "$(NOMBRE)" || { echo "Falta NOMBRE: make migracion NOMBRE=<nombre>"; exit 1; }
	DATABASE_URL=$(URL_DB_DESARROLLO) npm exec -w backend -- prisma migrate dev --name $(NOMBRE) $(if $(SOLO_CREAR),--create-only,)

build: preparar ## Construye backend y frontend
	npm run build -w backend
	npm run build -w frontend

lint: ## Formato (Prettier) y lint (oxlint) de los tres paquetes
	npm run format:check
	npm run lint

typecheck: preparar ## Comprobación de tipos de los tres paquetes
	npm run typecheck

test-unit: preparar ## Tests unitarios (sin base de datos)
	npm run test:unit -w backend

test-int: preparar db-up ## Tests de integración contra la base de pruebas
	npm run test:int -w backend

test: test-unit test-int ## Todos los tests

dev-backend: preparar db-up ## Arranca la API en http://localhost:3000 (con recarga)
	npm run start:dev -w backend

dev-frontend: ## Arranca el frontend en http://localhost:5173
	npm run dev -w frontend

ci-local: lint typecheck test build ## Lo mismo que comprueba la integración continua
