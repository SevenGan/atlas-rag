SHELL := /bin/bash

.PHONY: build up up-wsl down logs test lint demo ps

build:
	docker compose build

up:
	docker compose up -d --build

up-wsl:
	docker compose -f compose.yaml -f compose.wsl.yaml up -d --build web api chroma

down:
	docker compose down

logs:
	docker compose logs -f --tail=100

test:
	docker build -f backend/Dockerfile --target test backend
	docker build -f frontend/Dockerfile --target build frontend

demo:
	curl -fsS -X POST http://localhost:8080/api/demo | python3 -m json.tool

ps:
	docker compose ps

