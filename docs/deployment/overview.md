# Déploiement

Construire le web et l’API indépendamment depuis leurs workspaces ou via Turbo. Garder PostgreSQL et Redis sur des réseaux privés avec sauvegardes, identifiants restreints et suivi de capacité. Exécuter les migrations de déploiement comme étape contrôlée avant une version applicative compatible.

Fournir les variables suivantes depuis le coffre de la plateforme :

- `DATABASE_URL` : chaîne de connexion Neon pour l'application; configurer aussi l'accès direct requis pour les opérations de migration si l'endpoint transaction pooler est utilisé.
- `REDIS_URL` : Redis privé requis pour BullMQ et les traitements asynchrones.
- `JWT_ACCESS_SECRET` et `JWT_REFRESH_SECRET` : secrets aléatoires distincts de 32 caractères ou plus.
- `CORS_ORIGINS` : origine HTTPS exacte du frontend Vercel.
- `NEXT_PUBLIC_API_BASE_URL` : URL HTTPS de l'API Railway terminant par `/api/v1`.
- `WHATSAPP_BUSINESS_NUMBER` : numéro professionnel au format international, quand il sera fourni.

Ne pas définir `SKIP_INFRASTRUCTURE_CONNECTIONS` en production. Les intégrations Mobile Money exigent encore les comptes marchands, identifiants API, secrets de signature des callbacks et URLs de callback des opérateurs; aucun paiement ne doit être déclaré opérationnel avant ces vérifications. L'amorçage de l'administrateur se fait après l'inscription du compte : définir temporairement `INITIAL_ADMIN_EMAIL`, exécuter le seed, puis retirer cette variable. Ne jamais utiliser une adresse administrateur de démonstration.

Configurer CORS de production, terminaison TLS, journaux structurés, sondes de santé et limites de ressources. Les valeurs Compose servent au développement uniquement. Les builds mobiles utilisent Flutter et une URL d’API par environnement.
