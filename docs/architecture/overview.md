# Vue d'ensemble de l'architecture

Le dépôt contient trois applications séparées. pnpm et Turborepo orchestrent les espaces de travail JavaScript; Flutter conserve son SDK et son gestionnaire propres.

Le backend NestJS suit un monolithe modulaire. PostgreSQL est la seule base relationnelle et Prisma gère la persistance. Redis et BullMQ sont configurés comme points d'extension pour le cache et les traitements asynchrones. Les équipes ajoutent le comportement dans le domaine concerné sans créer de dépendances transversales opportunistes.

Le backend reste la source du contrat HTTP. Swagger publie OpenAPI; `api-contracts` génère les types TypeScript et `api-client` centralise les appels. Flutter pourra générer un client Dart depuis le même document. Les applications n'importent jamais le code interne backend.

Les premiers parcours backend comprennent l'inscription/connexion et le renouvellement JWT, les adresses du compte, la lecture publique du catalogue, la création backoffice de catégories/produits, la création d'ordres web WhatsApp et Android, l'historique client et la confirmation d'ordres web par un rôle autorisé.

Pour le web, l'ordre WhatsApp reste `AWAITING_REVIEW` jusqu'à vérification et confirmation du backoffice; aucun paiement web n'est déclenché. Les prix et frais de livraison sont calculés côté serveur à partir des variantes et zones configurées. Pour Android, la commande exige une adresse, une zone active et du stock disponible, crée une réservation temporaire et reste `AWAITING_PAYMENT`.

Les intégrations de paiement Mobile Money MTN/Orange, les notifications fournisseurs, la libération asynchrone des réservations expirées, la progression complète des livraisons, les affiliés, les rapports et l'administration avancée demeurent à réaliser. Aucun succès de paiement n'est simulé. Le wallet et iOS ne font pas partie du périmètre initial.
