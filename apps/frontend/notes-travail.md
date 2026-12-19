# Notes de travail - frontend

Date : 13/12/2026

## Perimetre

- Nous travaillons uniquement sur le frontend : `apps/frontend`.
- Ne pas modifier `apps/backend`, `apps/mobile`, `packages` ni `infrastructure` sans demande explicite.
- Ne pas lancer l'installation ni le build du monorepo complet.
- Le backend et le mobile servent seulement de reference pour les contrats d'API.

## Etat local

- L'installation des dependances du monorepo a ete arretee.
- `node_modules` a la racine est partiel et inutilisable en l'etat.
- `apps/frontend/package.json` depend de `@allz/api-client` et `@allz/api-contracts` en `workspace:*`.
  Un `npm install` seul dans `apps/frontend` echoue sur ces deux paquets.
- Installer depuis la racine, pour le frontend seulement :

```bash
corepack pnpm install --filter @allz/frontend...
cd apps/frontend
npm run dev        # http://localhost:3000
npm run build
npm run typecheck
npm run lint
```

- Les scripts `dev`, `build`, `typecheck` et `lint` sont dans `apps/frontend/package.json`.
