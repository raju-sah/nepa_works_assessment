.PHONY: help up down logs build shell-backend shell-frontend test-backend test-frontend seed

help: ## Show this help message
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

up: ## Start all services in the background
	docker compose up -d

down: ## Stop all services and remove containers
	docker compose down

logs: ## Tail logs for all services
	docker compose logs -f

build: ## Rebuild all services
	docker compose build

shell-backend: ## Open an interactive shell in the backend container
	docker compose exec backend bash

shell-frontend: ## Open an interactive shell in the frontend container
	docker compose exec frontend sh

test-backend: ## Run backend tests
	docker compose exec backend pytest

test-frontend: ## Run frontend tests
	docker compose exec frontend pnpm test

seed: ## Run the backend seed script to generate sample data
	docker compose exec backend python -m app.core.seed
