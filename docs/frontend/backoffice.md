# Frontend — backoffice `/admin` et attentes backend

> Document de travail côté frontend. Aucun endpoint n'est implémenté ici :
> ces notes décrivent ce que le backend NestJS devra exposer pour remplacer
> le stockage local de démonstration.

## 0. Connexion de démonstration

| Rôle           | E-mail                       | Mot de passe         |
| -------------- | ---------------------------- | -------------------- |
| Administrateur | `admin@allz.cm`              | `allz2026`           |
| Client (démo)  | n'importe quel e-mail valide | 6 caractères minimum |

`/admin` vérifie le cookie `allz_session` : seul le compte administrateur
passe (`src/proxy.ts`). Ces identifiants sont locaux au frontend et devront
disparaître avec l'API d'authentification.

## 1. Ce qui existe côté frontend

Routes du backoffice (client uniquement, protégées par le cookie `allz_session`
dans `src/proxy.ts`) :

| Route               | Écran                                                                                              |
| ------------------- | -------------------------------------------------------------------------------------------------- |
| `/admin`            | Aperçu (statistiques, meilleures ventes, dernières commandes)                                      |
| `/admin/produits`   | Produits par catégorie + ajout/retrait                                                             |
| `/admin/filtres`    | Filtres boutique : collections, catégories, types, gammes, couleurs, pointures                     |
| `/admin/annonces`   | Annonces et promotions affichées en haut du site                                                   |
| `/admin/commandes`  | Commandes + filtre de statut                                                                       |
| `/admin/clients`    | Clients + recherche + suspension                                                                   |
| `/admin/equipe`     | Comptes à privilèges : admin, livreur, comptable, affilié (dropshippeur)                           |
| `/admin/contenu`    | Service client : coordonnées, réseaux sociaux, FAQ, guide, livraison, CGU, confidentialité (FR/EN) |
| `/admin/parametres` | Réglages boutique                                                                                  |

Composants : `src/components/admin/*`. Données : `src/lib/admin-store.ts`
(`localStorage`, clé `allz_admin_state_v1`).

Limites actuelles (démonstration) :

- Les produits ajoutés dans `/admin` ne modifient pas le catalogue public
  (`src/data/catalog.json`). Il faut brancher l'API pour un effet réel.
- Les rôles ne sont pas vérifiés : toute session ouverte voit `/admin`.
- Aucune image n'est envoyée sur un serveur ; la photo est stockée en base64
  dans le navigateur (1,5 Mo maximum).
- Commandes et clients sont des exemples fixes.
- Les contenus « Service client » sont stockés dans `localStorage`
  (`src/lib/site-content.ts`, clé `allz_site_content_v1`) et relus par les
  pages publiques (`/faq`, `/guide`, `/livraison`, `/conditions`,
  `/confidentialite`, `/contact`).

## 2. Rôles et permissions attendus (backend)

`docs/api/openapi.md` prévoit les rôles `ADMIN`, `PRODUCT_MANAGER`,
`ORDER_MANAGER`. Le frontend doit masquer les écrans non autorisés et
le backend refuser les appels (403).

| Action                       | Rôle minimal      |
| ---------------------------- | ----------------- |
| Aperçu (statistiques)        | `ADMIN`           |
| Produits : ajout / retrait   | `PRODUCT_MANAGER` |
| Commandes : liste + statut   | `ORDER_MANAGER`   |
| Clients : liste + suspension | `ADMIN`           |
| Paramètres boutique          | `ADMIN`           |

## 3. Endpoints à exposer

Préfixe suggéré : `/api/admin` (cookie `httpOnly` + `Secure`, CSRF).

| Méthode  | Chemin                             | Usage frontend                                    |
| -------- | ---------------------------------- | ------------------------------------------------- |
| `GET`    | `/api/admin/overview`              | Statistiques de l'aperçu                          |
| `GET`    | `/api/admin/filters`               | Réglages des filtres boutique                     |
| `PUT`    | `/api/admin/filters`               | Enregistrer les filtres boutique                  |
| `GET`    | `/api/admin/products?category=&q=` | Grille produits                                   |
| `POST`   | `/api/admin/products`              | Ajouter une chaussure                             |
| `DELETE` | `/api/admin/products`              | Retirer des produits (liste d'ids)                |
| `PATCH`  | `/api/admin/products/{id}/stock`   | Stock et disponibilité (0 = rupture)              |
| `GET`    | `/api/admin/announcements`         | Liste des annonces                                |
| `POST`   | `/api/admin/announcements`         | Publier une annonce / promotion                   |
| `PATCH`  | `/api/admin/announcements/{id}`    | Publier ou masquer une annonce                    |
| `DELETE` | `/api/admin/announcements/{id}`    | Supprimer une annonce                             |
| `GET`    | `/api/announcements`               | Annonces actives pour le site public              |
| `GET`    | `/api/admin/orders?status=`        | Commandes filtrées                                |
| `PATCH`  | `/api/admin/orders/{id}/status`    | Changer le statut                                 |
| `GET`    | `/api/admin/users?q=`              | Liste clients                                     |
| `GET`    | `/api/admin/staff`                 | Comptes à privilèges                              |
| `POST`   | `/api/admin/staff`                 | Créer un compte (rôle, e-mail, nom)               |
| `DELETE` | `/api/admin/staff/{id}`            | Supprimer un compte (jamais le dernier admin)     |
| `PATCH`  | `/api/admin/users/{id}/suspension` | Suspendre / rétablir un client                    |
| `GET`    | `/api/admin/settings`              | Paramètres boutique                               |
| `PUT`    | `/api/admin/settings`              | Enregistrer les paramètres                        |
| `POST`   | `/api/admin/media`                 | Envoi de la photo produit (multipart)             |
| `GET`    | `GET`                              | `/api/content/{slug}`                             | FAQ, guide, livraison, CGU, confidentialité |
| `PUT`    | `/api/admin/content/{slug}`        | Modifier une page éditoriale                      |
| `GET`    | `/api/admin/content/socials`       | Liens des réseaux sociaux (en-tête accueil)       |
| `PUT`    | `/api/admin/content/socials`       | Enregistrer les liens des réseaux sociaux         |
| `POST`   | `/api/admin/recap/send`            | Déclencher l'envoi du récapitulatif annuel (test) |

Formats attendus :

- Produit : `{ id, name, description, category, priceCfa, quantity, sizes[], image, types[], rating, reviews }`.
- Commande : `{ id, product, date, priceCfa, payment, status }` avec
  `status ∈ attente | expedie | livre | echec`.
- Client : `{ id, name, email, orders, totalSpent, suspended }`.
- Réglages : `{ storeName, deliveryFee, promoCode, promoPercent, whatsapp, yearlyRecap }`.
- Compte à privilèges : `{ id, name, email, role, createdAt }` avec
  `role ∈ admin | livreur | comptable | affilie`. Le backend doit refuser la
  suppression du dernier compte `admin` et envoyer un e-mail d'invitation
  (définir le mot de passe) au nouveau membre.
- Produit : le champ `tier` (gamme) vaut `entree | milieu | haut | premium`.
- Contenu : même forme que `src/lib/content.ts` (`{ title, intro, sections, faq }`,
  chaque texte en `{ fr, en }`).
- Réseaux sociaux : `[{ label, url }]` (Facebook, Instagram, TikTok, X par défaut).
- Filtres boutique (`allz_filter_settings_v1`) : `{ filterCollections[], productCategories[],
types[], tiers[], colors[], sizeMin, sizeMax, sizeStep }`. Le backend doit
  valider `sizeMin < sizeMax` et `sizeStep >= 1`.
- Stock produit : `quantity` (entier >= 0, 0 = indisponible). Le backend doit
  refuser une commande si le stock est insuffisant et décrémenter à la validation.
- Annonces (`allz_announcements_v1`) : `{ id, title, message, link, tone, active, createdAt }`
  avec `tone ∈ promo | info`. Seules les annonces `active` sont affichées.
- Mot de passe : le changement dans `/compte` est local (`allz_accounts_v1`). Le
  backend doit exposer `POST /api/auth/change-password` (mot de passe actuel +
  nouveau, cookie `httpOnly`, déconnexion des autres sessions).
- Accueil (`allz_home_content_v1`) : forme `HomeContent` de `src/lib/home-content.ts`
  (`heroSlides` avec `image`, `title`, `sub`, `href` bilingues ; `brands` ;
  `homeCollections` ; `categories` ; `promo` avec images ordinateur/mobile et
  textes FR/EN ; `texts` pour les titres et boutons). Endpoints attendus :
  `GET /api/home` (public) et `PUT /api/admin/home` (rôle `ADMIN`). Les images
  choisies dans `/admin/accueil` sont compressées côté navigateur pour la démo ;
  le backend devra les stocker via `POST /api/admin/media` et renvoyer une URL.
  Penser à `revalidateTag('home')` après enregistrement.

## 4. Formulaires publics sans backend aujourd'hui

| Écran                  | Action actuelle                       | Endpoint attendu                       |
| ---------------------- | ------------------------------------- | -------------------------------------- |
| `/contact`             | Validation locale + message de succès | `POST /api/contact`                    |
| `/mot-de-passe-oublie` | Validation locale + message de succès | `POST /api/auth/forgot-password` (202) |
| Newsletter (footer)    | Redirection `/maintenance`            | `POST /api/newsletter`                 |
| `/favoris`             | `localStorage`                        | `GET/POST/DELETE /api/favorites`       |
| `/panier`              | `localStorage`                        | `/api/cart`                            |
| `/compte`              | `localStorage` + cookie JS            | `/api/auth/me`, `logout`, commandes    |

## 4 bis. Récapitulatif annuel des clients

Le frontend règle seulement l'option dans `/admin/parametres`
(`yearlyRecap`, case à cocher) et simule un déclenchement. Le backend doit :

1. Prévoir une tâche planifiée (BullMQ ou cron) le 31 décembre, ou le 1er janvier.
2. Pour chaque client ayant au moins une commande, calculer : nombre de commandes,
   total dépensé (FCFA), article le plus acheté, pointure ou catégorie préférée.
3. Envoyer un e-mail bilingue (FR/EN selon la langue du client) avec ce résumé,
   un lien vers `/compte` et un lien de désinscription.
4. Respecter l'option `yearlyRecap` enregistrée dans les réglages boutique.
5. Exposer `POST /api/admin/recap/send` pour un envoi de test (rôle `ADMIN`).
6. Ne pas envoyer deux fois le même récapitulatif : journaliser l'envoi
   (`userId`, `year`, `sentAt`).

## 4 ter. Règle d'accès (rappel)

Le panier, les favoris, le compte, la commande et l'admin demandent toujours une
session (`src/proxy.ts`). Ajouter au panier, acheter et aimer un article
redirigent vers `/connexion?next=…` sans compte. Ces règles restent valables
quand le backend prendra le relais : les routes protégées et les actions
serveur devront vérifier le cookie `httpOnly` et renvoyer 401 sinon.

## 5. Points à prévoir pour le CMS

- Revalidation après publication : `POST /api/revalidate` (secret partagé)
  appelle `revalidateTag('catalog')` et `revalidateTag('content')`.
- Images produits : URL absolues + `width`/`height` pour passer à `next/image`.
- Le backoffice devra utiliser les variables `CMS_API_URL` et `CMS_API_TOKEN`
  côté serveur uniquement (jamais `NEXT_PUBLIC_` pour le jeton).
- Une fois les endpoints livrés : remplacer `src/lib/admin-store.ts` par des
  appels `@allz/api-client`, et `getInfoPage()` par un `fetch` vers `/api/content`.
