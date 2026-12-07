# Configuration locale

Installer Node.js 22+, pnpm 12+ via Corepack et Docker Compose v2. Pour le mobile, installer Flutter stable et Android Studio.

À la racine, copier .env.example en .env et choisir un mot de passe local privé. Pour le web local, copier apps/frontend/.env.example vers apps/frontend/.env.local. Lancer pnpm install puis docker compose up -d postgres redis. Générer Prisma avec pnpm db:generate. Démarrer l’API par pnpm --filter @allz/backend dev et le web par pnpm --filter @allz/frontend dev. Swagger est disponible sur /api/docs.

Flutter utilise son propre outillage : cd apps/mobile; flutter create --platforms=android .; flutter pub get; flutter run. Le dossier de plateforme Android est à générer avec le SDK local.

Vérifications : pnpm lint, pnpm typecheck, pnpm build. Base : pnpm db:migrate et pnpm db:studio. Arrêt des services : pnpm infra:down.
