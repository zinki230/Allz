# Architecture overview

Un dépôt contient trois applications séparées. pnpm et Turborepo orchestrent les espaces de travail JavaScript; Flutter conserve son SDK et son gestionnaire propres.

Le backend NestJS est un monolithe modulaire. Les domaines possèdent leur logique et utilisent les services communs derrière des frontières explicites. PostgreSQL est la source relationnelle; Prisma gère la persistance. Redis soutient le cache et BullMQ les tâches. Ne séparez pas les services avant qu’un besoin opérationnel le justifie.

Le backend est la source du contrat HTTP. Swagger publie OpenAPI; api-contracts génère les types TypeScript; api-client centralise les appels. Flutter pourra générer un client Dart depuis le même document. Les apps n’importent jamais le code interne backend.

Les points d’extension couvrent auth, utilisateurs, rôles, permissions, clients, adresses, catégories, produits, variantes/images, paniers, commandes, inventaire, entrepôts, mouvements de stock, paiements/prestataires, livraisons/zones, affiliés, commissions, notifications, rapports, fichiers, paramètres et journal d’audit. Ils restent vides : aucune fonctionnalité métier n’est prétendue livrée.
