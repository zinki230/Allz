# Analyse du frontend existant

## Travail déjà réalisé

Le frontend repris depuis la branche `main` du dépôt GitHub contient une boutique Next.js App Router construite depuis la maquette « Allz S » : page d’accueil avec carousel et collections, listing boutique avec recherche, filtres et pagination, formulaires d’inscription/connexion, navigation responsive, traduction français/anglais, favoris locaux, pages de maintenance et ressources visuelles.

Les fonctions sont regroupées par domaine dans `apps/frontend/src/features` : `auth`, `catalog`, `favorites` et `locale`. Les routes restent dans `src/app`; les composants de navigation et de présentation transversaux restent dans `src/components`. Les exports Figma et la documentation d’origine sont conservés comme références.

## État d’intégration

- Le catalogue provient de `features/catalog/data/catalog.json`; `getCatalog()` ne fait pas de requête HTTP.
- L’interface n’utilise encore ni `@allz/api-client` ni les types OpenAPI générés. Les endpoints évoqués dans l’ancienne documentation sont des propositions, pas des routes backend existantes.
- Les formulaires utilisent `FormData` et une validation locale; React Hook Form et Zod sont installés mais ne sont pas encore utilisés dans ces parcours.
- Les comptes sont simulés dans `localStorage`. `allz_session` est un cookie modifiable par JavaScript et le proxy contrôle seulement sa présence. Ce mécanisme sert à une démonstration d’interface et ne constitue pas une authentification ou une autorisation sécurisée.
- Les favoris et la langue sont stockés localement dans le navigateur.
- La route catch-all affiche une page de maintenance pour les routes inconnues; une vraie page 404 et les parcours client restent à créer.
- Les images sont servies depuis `public/images`; leur poids et l’usage de balises `<img>` devront être optimisés avant une mise en production.

## Suite recommandée

1. Garder l’interface exploitable sur le seed de démonstration pendant que le backend définit ses vrais DTOs et endpoints.
2. Générer le contrat TypeScript avec `pnpm api:types`; consommer ce contrat uniquement via `@allz/api-client`.
3. Remplacer l’authentification simulée par des endpoints backend et des cookies `HttpOnly`, `Secure` en production, avec contrôles d’accès côté serveur.
4. Remplacer le seed par les réponses API une fois le contrat catalogue disponible; ne pas coder les routes suggérées dans l’archive sans accord backend.
5. Ajouter les tests de composants et parcours, convertir les formulaires vers React Hook Form/Zod, puis améliorer l’accessibilité et l’optimisation des images.
