# Stratégie des données

Le schéma est dans apps/backend/prisma/schema.prisma, les migrations dans prisma/migrations et le point d’entrée seed dans prisma/seed.ts. Seuls le générateur et le datasource existent : le modèle métier attend l’étape de conception.

PostgreSQL est la source relationnelle. Utiliser Decimal pour l’argent, documenter l’arrondi et retenir XAF comme devise initiale. Standardiser identifiants et timestamps. Définir les clés étrangères et index, préférer les suppressions restrictives et préserver commandes, paiements, stock et audit.

En local : pnpm db:migrate crée et applique une migration; relire le SQL avant commit. En déploiement : pnpm db:deploy. Régénérer Prisma après évolution. Les seeds restent déterministes, sans données réalistes de clients/commandes.
