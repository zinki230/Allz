# Configuration locale

Installer Node.js 22+, pnpm 12+ via Corepack et Docker Compose v2. Pour le mobile, installer Flutter stable et Android Studio.

À la racine, copier `.env.example` en `.env` et générer deux secrets JWT distincts d'au moins 32 caractères. Pour le web local, copier `apps/frontend/.env.example` vers `apps/frontend/.env.local`. Lancer `pnpm install`, puis `docker compose up -d postgres redis`. Générer Prisma avec `pnpm db:generate`, appliquer le schéma avec `pnpm db:migrate`, puis démarrer l’API par `pnpm --filter @allz/backend dev` et le web par `pnpm --filter @allz/frontend dev`. Swagger est disponible sur `/api/docs`.

Si Docker Desktop n'est pas disponible, une instance PostgreSQL 17 locale peut être utilisée avec `DATABASE_URL`. En mode API sans Redis, définir `SKIP_INFRASTRUCTURE_CONNECTIONS=true`; cela désactive l'initialisation BullMQ. Les traitements asynchrones ne fonctionneront pas dans ce mode. Ne jamais commiter `.env` ou `.env.local`.

Pour activer la connexion/inscription Google, créer un identifiant OAuth de type application Web dans Google Cloud Console. Ajouter `http://localhost:3000` aux origines JavaScript autorisées. Renseigner le même identifiant public dans `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (web) et `GOOGLE_CLIENT_ID` (API), puis redémarrer les deux applications. Le backend vérifie le jeton Google et l'adresse e-mail confirmée avant de créer ou rattacher un compte. En production, ajouter les domaines Web exacts aux origines autorisées, configurer ces deux variables dans Vercel/Railway et autoriser l'origine du frontend dans `CORS_ORIGINS`. Le cookie de renouvellement est HttpOnly; privilégier des domaines personnalisés de même site pour éviter le blocage des cookies tiers.

Flutter utilise son propre outillage : cd apps/mobile; flutter create --platforms=android .; flutter pub get; flutter run. Le dossier de plateforme Android est à générer avec le SDK local.

Vérifications : pnpm lint, pnpm typecheck, pnpm build. Base : pnpm db:migrate et pnpm db:studio. Arrêt des services : pnpm infra:down.

E-mail et notifications : activer Redis (ne pas utiliser SKIP_INFRASTRUCTURE_CONNECTIONS=true), puis renseigner RESEND_API_KEY et EMAIL_FROM côté backend. Le panneau /admin/notifications met les e-mails en file BullMQ et affiche SENT/FAILED dans le journal. SMS, Push et WhatsApp requièrent encore leurs adaptateurs fournisseur.
