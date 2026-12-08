# Contrats OpenAPI

Swagger est exposé à `/api/docs`. `pnpm api:spec` construit le backend et écrit le document local dans `apps/backend/src/generated` (ignoré par Git). `pnpm api:types` régénère ce document, puis met à jour `packages/api-contracts/src/generated/api.ts`. Ne jamais modifier les fichiers générés à la main.

Le backend est la source de vérité. Décrire DTO et réponses dans les contrôleurs, régénérer spécification et types dans la même PR et examiner le diff. Le frontend importe `api-contracts` et `api-client`, jamais les sources internes du backend. Le document OpenAPI pourra aussi générer un client Dart.

Les routes actuellement exposées couvrent l'authentification (`register`, `login`, `refresh`, `logout`), la lecture du catalogue, la création backoffice de catégories/produits, les adresses client, l'historique client, la création d'ordres web WhatsApp et Android, et la confirmation backoffice d'un ordre web.

L'inscription crée un compte client sans rôle administratif. `pnpm db:seed` crée les rôles `ADMIN`, `PRODUCT_MANAGER`, `ORDER_MANAGER` et leurs permissions, sans créer d'utilisateur. Pour accorder l'accès initial administrateur à un compte existant, fournir temporairement `INITIAL_ADMIN_EMAIL` au seed.

Le numéro marchand WhatsApp se configure avec `WHATSAPP_BUSINESS_NUMBER`. Sans cette valeur, l'ordre web est enregistré et la réponse indique `whatsAppUrl: null`. Le navigateur n'accepte aucun montant calculé côté client comme vérité : les prix proviennent des variantes enregistrées.

Les paiements Mobile Money ne sont pas opérationnels tant que les comptes marchands et les intégrations MTN/Orange ne sont pas configurés. Un ordre Android demeure `AWAITING_PAYMENT`; aucun statut de paiement positif ne peut être fourni par le client. La création mobile exige une zone de livraison active et réserve le stock disponible pour 20 minutes. Le mécanisme de libération automatique des réservations expirées et les adaptateurs signés de callback fournisseur font partie des travaux d'intégration à terminer avant production.
