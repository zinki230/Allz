# Allz e-commerce

Fondations d’une plateforme e-commerce dans un dépôt unique, conçues pour le travail parallèle des équipes backend, web et mobile.

## Architecture

- `apps/backend` : API NestJS en monolithe modulaire, Prisma et PostgreSQL, Redis/BullMQ, Swagger/OpenAPI.
- `apps/frontend` : application web Next.js App Router, TypeScript strict et Tailwind CSS.
- `apps/mobile` : base Flutter indépendante du workspace JavaScript.
- `packages/api-contracts` : types générés depuis le document OpenAPI du backend.
- `packages/api-client` : client HTTP TypeScript typé partagé par les applications web.
- `packages/shared-types` : types transversaux réellement indépendants des contrats HTTP.
- `docs/` : architecture, configuration, collaboration, API, données et déploiement.

Le frontend reprend l’interface existante (accueil, boutique, connexion/inscription, navigation FR/EN) et l’organise par fonctionnalités. Son catalogue et son authentification sont encore locaux et servent uniquement à la démonstration; voir [l’analyse frontend](docs/frontend/analysis.md). Le raccordement réel doit suivre l’OpenAPI généré par le backend.

Le backend comprend les premiers parcours d'authentification, de catalogue, d'adresses et de commandes. Le schéma Prisma et la migration initiale sont une base évolutive, à valider avec les règles métier avant production. Les intégrations marchandes MTN/Orange et les traitements de notifications restent à configurer et implémenter.

## Prérequis

Node.js 22.12 ou ultérieur, Corepack avec pnpm 12, Docker Compose v2. Installer aussi Flutter stable et Android Studio pour le mobile.

## Installation et démarrage local

1. Copier `.env.example` vers `.env` et remplacer les valeurs locales d’exemple.
2. Exécuter `pnpm install`.
3. Démarrer PostgreSQL et Redis : `docker compose up -d postgres redis`.
4. Générer Prisma : `pnpm db:generate`.
5. Lancer indépendamment l’API avec `pnpm --filter @allz/backend dev` et le web avec `pnpm --filter @allz/frontend dev`.

La documentation Swagger est servie par l’API à `http://localhost:4000/api/docs`. L’API exige PostgreSQL et Redis disponibles. Voir [configuration détaillée](docs/development/setup.md).

## Commandes principales

- `pnpm dev` : lance les applications JavaScript en mode développement.
- `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm format:check` : contrôles du monorepo.
- `pnpm infra:up` / `pnpm infra:down` : démarre ou arrête les services locaux.
- `pnpm db:generate`, `pnpm db:migrate`, `pnpm db:deploy`, `pnpm db:studio`, `pnpm db:seed` : commandes Prisma.
- `pnpm api:spec` : construit l’API et génère le document OpenAPI local.
- `pnpm api:types` : régénère OpenAPI puis les types TypeScript partagés.
- Flutter : `cd apps/mobile`, puis `flutter create --platforms=android .`, `flutter pub get` et `flutter run`.

## Collaboration

Consulter [l’architecture](docs/architecture/overview.md), [les règles d’équipe](docs/development/collaboration.md), [CONTRIBUTING.md](CONTRIBUTING.md) et les consignes de [AGENTS.md](AGENTS.md). Les changements de contrat API et de packages partagés se coordonnent avec les équipes consommatrices.
