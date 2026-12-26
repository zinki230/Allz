# Déploiement VPS Ubuntu

Le fichier `docker-compose.production.yml` est la configuration de production. Il lance le frontend Next.js en mode production, l’API NestJS, PostgreSQL 17, Redis et Caddy. PostgreSQL et Redis restent sur le réseau Docker privé; seul Caddy publie les ports 80 et 443.

## Préparation

1. Pointer les enregistrements DNS A de `SITE_DOMAIN` et `api.SITE_DOMAIN` vers l’adresse IPv4 du VPS.
2. Ouvrir le pare-feu uniquement pour SSH, HTTP (80) et HTTPS (443). Ne pas publier les ports PostgreSQL (5432) ou Redis (6379).
3. Installer Docker Engine et le plugin Docker Compose sur Ubuntu. Utiliser une clé SSH pour l’administration.
4. Copier `.env.production.example` vers `.env.production`, créer des secrets distincts et longs pour PostgreSQL, Redis et les deux JWT, puis renseigner Google OAuth et Resend après vérification de leurs domaines.
5. Lancer `docker compose --env-file .env.production -f docker-compose.production.yml up -d --build` depuis la racine du dépôt.
6. Vérifier `docker compose --env-file .env.production -f docker-compose.production.yml ps`, `https://SITE_DOMAIN` et `https://api.SITE_DOMAIN/api/v1/health`.

Le conteneur API applique `prisma migrate deploy` avant de démarrer. Le seed des rôles est séparé : après avoir créé un utilisateur administrateur par inscription, exécuter ponctuellement `docker compose --env-file .env.production -f docker-compose.production.yml run --rm -e INITIAL_ADMIN_EMAIL=admin@domaine.tld backend pnpm --filter @allz/backend prisma:seed` avec l’adresse réelle du compte.

## Exploitation

- Sauvegarder PostgreSQL régulièrement et tester la restauration. Le volume Docker seul n’est pas une sauvegarde.
- Les images produits sont stockées dans le volume Docker `product_uploads`, monté dans `/repo/uploads` et servi par l’API sous `/uploads`. Inclure ce volume dans les sauvegardes du VPS; conserver le volume lors des mises à jour et ne jamais lancer `down -v` en production.
- Garder Redis, PostgreSQL et le fichier `.env.production` accessibles uniquement à l’administrateur du VPS.
- Suivre les journaux avec `docker compose --env-file .env.production -f docker-compose.production.yml logs -f backend frontend caddy`.
- Une commande `down` ne doit pas supprimer les volumes persistants. Ne jamais exécuter `down -v` sur la production.
- Configurer Google Cloud avec les deux origines HTTPS et conserver le même identifiant OAuth côté frontend et backend.
- Les e-mails de commande nécessitent Redis actif, une clé Resend valide et un expéditeur vérifié. Les fournisseurs Mobile Money, SMS, push et WhatsApp ne sont pas rendus opérationnels par ce Compose.

Le déploiement par IP seule ne fournit pas un certificat public HTTPS. Un domaine contrôlé et ses DNS doivent être configurés avant l’ouverture du site aux clients.
