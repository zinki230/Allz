# Stratégie des données

Le schéma initial se trouve dans `apps/backend/prisma/schema.prisma`, les migrations dans `apps/backend/prisma/migrations` et les données de référence de rôles/permissions dans `apps/backend/prisma/seed.ts`. Ce modèle constitue une base à faire évoluer après validation métier; il n'est pas présenté comme définitif.

PostgreSQL est la seule base relationnelle. Les montants utilisent `Decimal(14,0)` en XAF et sont arrondis à l'unité de FCFA. Les relations des commandes, paiements, mouvements de stock et journaux d'audit empêchent la suppression en cascade de l'historique.

En local, `pnpm db:migrate` crée et applique une migration; relire le SQL avant commit. En déploiement, `pnpm db:deploy`. Régénérer Prisma après évolution. Le seed crée uniquement rôles et permissions, sans utilisateurs ni commandes de démonstration. Pour promouvoir un compte déjà inscrit, définir temporairement `INITIAL_ADMIN_EMAIL` avec l'adresse exacte puis exécuter `pnpm db:seed`; ne jamais y placer un mot de passe.

La migration initiale a été générée depuis le schéma mais n'a pas été appliquée : aucune instance PostgreSQL n'était disponible pendant cette étape. L'appliquer et la vérifier avant tout déploiement.
