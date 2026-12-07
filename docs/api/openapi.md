# Contrats OpenAPI

Swagger est exposé à /api/docs. `pnpm api:spec` construit le backend et écrit le document dans `apps/backend/src/generated` (ignoré par Git). `pnpm api:types` régénère d’abord ce document, puis met à jour `packages/api-contracts/src/generated/api.ts`. Ne jamais modifier les fichiers générés à la main.

Le backend est la source de vérité. Décrire DTO et réponses dans les contrôleurs, régénérer spécification et types dans la même PR et examiner le diff. Le frontend importe api-contracts et api-client, jamais les sources backend. Le document peut ensuite générer un client Dart.

api-client construit le client openapi-fetch typé sur les chemins générés, centralise l’URL de base, ajoute le bearer token via middleware et notifie les réponses 401. Les résultats restent typés selon le contrat OpenAPI. La persistance et le renouvellement des jetons attendent la conception auth; éviter le stockage sensible par défaut dans localStorage.
