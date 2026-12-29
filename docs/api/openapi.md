# Contrats OpenAPI

Swagger est exposé à `/api/docs`. `pnpm api:spec` construit le backend et écrit le document local dans `apps/backend/src/generated` (ignoré par Git). `pnpm api:types` régénère ce document, puis met à jour `packages/api-contracts/src/generated/api.ts`. Ne jamais modifier les fichiers générés à la main.

Le backend est la source de vérité. Décrire DTO et réponses dans les contrôleurs, régénérer spécification et types dans la même PR et examiner le diff. Le frontend importe `api-contracts` et `api-client`, jamais les sources internes du backend. Le document OpenAPI pourra aussi générer un client Dart.

Les routes actuellement exposées couvrent l'authentification (`register`, `login`, `google`, `refresh`, `logout`, `me`), la lecture du catalogue, la création backoffice de catégories/produits, les adresses client, l'historique client, la création d'ordres web WhatsApp et Android, et la confirmation backoffice d'un ordre web.

La route `POST /api/v1/auth/google` reçoit le champ `credential` fourni par Google Identity Services. L'API vérifie le jeton avec l'identifiant OAuth configuré et n'accepte que les adresses Google confirmées. Un compte portant déjà cette adresse est lié à cette identité Google; un nouveau compte est créé sinon. Le jeton de renouvellement est remis en cookie HttpOnly; le jeton d'accès reste en mémoire dans le navigateur.

La route protégée `GET /api/v1/auth/me` renvoie le profil actif et ses codes de rôle pour hydrater la session de l'interface. Elle exige un jeton d'accès Bearer valide.

Les nouveaux écrans d'exploitation peuvent lire `GET /api/v1/orders/admin?status=...` avec les rôles `ADMIN` ou `ORDER_MANAGER` et la permission `orders:read`. Le coursier peut lire uniquement ses missions avec `GET /api/v1/courier/deliveries` (`COURIER`, `delivery:read`); les changements d'état continuent d'utiliser les transitions validées de `PATCH /api/v1/admin/deliveries/:id/status`.

La page publique À propos est lue sur `GET /api/v1/content/about`. Un administrateur peut publier son contenu bilingue (titre, introduction et sections) avec `PUT /api/v1/admin/content/about`; la valeur est conservée dans la table `settings`. Les produits exposent aussi leur marque facultative dans les réponses catalogue et acceptent `brand` lors de leur création ou modification.

L'inscription crée un compte client sans rôle administratif. `pnpm db:seed` crée les rôles `ADMIN`, `PRODUCT_MANAGER`, `ORDER_MANAGER` et leurs permissions, sans créer d'utilisateur. Pour accorder l'accès initial administrateur à un compte existant, fournir temporairement `INITIAL_ADMIN_EMAIL` au seed.

Le numéro marchand WhatsApp se configure avec `WHATSAPP_BUSINESS_NUMBER`. Sans cette valeur, l'ordre web est enregistré et la réponse indique `whatsAppUrl: null`. Le navigateur n'accepte aucun montant calculé côté client comme vérité : les prix proviennent des variantes enregistrées.

Les paiements Mobile Money ne sont pas opérationnels tant que les comptes marchands et les intégrations MTN/Orange ne sont pas configurés. Un ordre Android demeure `AWAITING_PAYMENT`; aucun statut de paiement positif ne peut être fourni par le client. La création mobile exige une zone de livraison active et réserve le stock disponible pour 20 minutes. Le mécanisme de libération automatique des réservations expirées et les adaptateurs signés de callback fournisseur font partie des travaux d'intégration à terminer avant production.

Les commandes back-office sont consultées via GET /api/v1/orders/admin et confirmées via POST /api/v1/orders/{id}/confirm-web. La gestion des comptes utilise GET /api/v1/admin/users, GET /api/v1/admin/roles et PATCH /api/v1/admin/users/{id}/status. Les notifications sont listées via GET /api/v1/admin/notifications et mises en file avec POST /api/v1/admin/notifications. L’envoi e-mail passe par BullMQ/Redis et Resend côté backend.

À chaque création d’ordre via l’API (web, WhatsApp ou Android), une notification `admin-new-order` est mise en file pour chaque compte actif ayant le rôle `ADMIN`. Elle contient le numéro, le statut, le canal, les coordonnées client, l’adresse, les articles avec SKU, quantités et prix, le sous-total, les frais et le total. Le checkout web envoie aussi un reçu bref au compte client.
