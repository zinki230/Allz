# Allz — Frontend

Frontend du site e-commerce **Allz**, développé avec **Next.js (App Router)** à partir de la
maquette Figma « Allz S ». Ce dépôt ne contient **que le frontend** : le backend
(CMS / API admin, stocks, commandes, paiements) sera branché plus tard via la couche de
données décrite plus bas.

- Maquette Figma : `CNXlw2mjXnT6ioHknzmG4b`
- Dépôt distant : <https://github.com/zinki230/Allz>
- Spécification complète du back-office : [`docs/CMS.md`](docs/CMS.md)

---

## Stack technique

| Domaine | Choix |
| --- | --- |
| Framework | **Next.js 16** (App Router, React Server Components, Turbopack) |
| Langage | **TypeScript** (strict) |
| UI | **React 19** |
| Styles | **Tailwind CSS v4** (`@tailwindcss/turbopack`) + CSS personnalisé dans `app/globals.css` |
| Polices | `next/font/google` — Barlow (titres), Inter (texte), Montserrat (marque) |
| Lint | **ESLint 10** + `eslint-config-next` |
| Données | Couche locale *CMS-ready* (`data/catalog.json` → `lib/catalog.ts`) |
| i18n | Dictionnaire FR/EN maison (`lib/i18n.ts`) + `LocaleProvider` (contexte React) |
| Dépendances runtime | `next`, `react`, `react-dom` uniquement — aucune librairie UI externe |

Contraintes prises en compte : volume d'utilisateurs important → rendu serveur, pages
statiques quand c'est possible, métadonnées SEO par page, images optimisables et zéro
donnée codée en dur dans les composants.

---

## Démarrage

### Avec le script (recommandé)

```bash
./scripts/start.sh            # développement → http://localhost:3000
PORT=3100 ./scripts/start.sh  # autre port
./scripts/start.sh prod       # build + serveur de production
./scripts/start.sh build      # build seul
./scripts/start.sh lint       # ESLint
./scripts/start.sh check      # lint + TypeScript + build
./scripts/start.sh help       # aide
```

Le script vérifie Node (≥ 20), installe les dépendances si `node_modules` est absent,
signale un port déjà occupé et quitte avec un code d'erreur explicite en cas de problème.

### Sans le script

```bash
npm install
npm run dev        # développement
npm run build      # build de production
npm start          # serveur de production (après build)
npm run lint       # ESLint
```

### Variables d'environnement

Aucune variable n'est nécessaire pour faire tourner le site. Le fichier `.env.example`
documente uniquement l'outil MCP Figma utilisé pour extraire la maquette (clé lue depuis
`.env`, jamais versionnée) :

```bash
cp .env.example .env
# renseigner FIGMA_API_KEY (token Figma en lecture seule)
```

---

## Architecture

```
.
├── app/                      # Routes (App Router)
│   ├── layout.tsx            # Layout racine : polices, métadonnées, LocaleProvider
│   ├── page.tsx              # Accueil
│   ├── boutique/page.tsx     # Boutique (lit ?q= depuis l'URL)
│   ├── produit/[id]/page.tsx # Fiche produit
│   ├── panier/page.tsx       # Panier (protégé)
│   ├── commande/page.tsx     # Paiement / tunnel de commande
│   ├── commande/resultat/    # Paiement valide / échoué
│   ├── bienvenue/page.tsx    # Onboarding mobile (rejouable)
│   ├── connexion/page.tsx    # Connexion
│   ├── inscription/page.tsx  # Inscription
│   ├── verification/page.tsx # Vérification du code à 4 chiffres (mobile)
│   ├── maintenance/page.tsx  # Page « En maintenance » (cible des liens génériques)
│   ├── manifest.ts           # Manifeste PWA (nom, icônes, thème, standalone)
│   ├── [...slug]/page.tsx    # Catch-all : toute route non conçue → maintenance
│   └── globals.css           # Design system (variables CSS + composants)
│
├── middleware.ts             # Garde d'accès : redirige vers /connexion sans session
│
├── components/               # Composants React
│   ├── AuthProvider.tsx      # Contexte de session (user, signIn, signUp, signOut)
│   ├── AuthScreen.tsx        # Écran connexion / inscription partagé
│   ├── LoginForm.tsx         # Formulaire de connexion + redirection `next`
│   ├── SignupForm.tsx        # Formulaire d'inscription → /verification
│   ├── VerificationForm.tsx  # Code de vérification à 4 chiffres (mobile)
│   ├── LocaleProvider.tsx    # Contexte de langue (FR/EN) + persistance localStorage
│   ├── LanguageSwitcher.tsx  # Sélecteur FRA / ENG
│   ├── Header.tsx            # Barre de recherche, nav, favoris, panier, compte
│   ├── Footer.tsx            # Liens, newsletter, mentions
│   ├── HeroCarousel.tsx      # Carousel héro (autoplay, boucle, reduced-motion)
│   ├── ProductCard.tsx       # Carte produit (favoris, prix CFA, pointures)
│   ├── Shop.tsx              # Boutique côté client : filtres, tri, pagination
│   ├── ProductDetail.tsx     # Fiche produit : galerie, pointures, quantité, achat
│   ├── CartView.tsx          # Panier : lignes, quantités, totaux
│   ├── Checkout.tsx          # Paiement : coordonnées, Orange Money / MoMo, récapitulatif
│   ├── OrderResult.tsx       # Écran paiement valide / échoué
│   ├── Onboarding.tsx        # Écran de lancement + 3 slides (mobile / PWA)
│   ├── OnboardingGate.tsx    # Premier lancement : affiche l'onboarding une seule fois
│   ├── MobileTabBar.tsx      # Barre d'onglets mobile (Accueil / Boutique / Panier / Compte)
│   ├── PwaRegister.tsx       # Enregistrement du service worker (production)
│   ├── Maintenance.tsx       # Écran de maintenance localisé
│   ├── FormToMaintenance.tsx # Formulaire sans backend → redirige vers /maintenance
│   └── ClientEffects.tsx     # Animations au scroll (IntersectionObserver)
│
├── lib/
│   ├── catalog.ts            # Types du catalogue + getCatalog()/findProduct()/formatCfa()
│   ├── session.ts            # Session (cookie `allz_session`, localStorage, validation)
│   ├── favorites.ts          # Store de favoris (useSyncExternalStore)
│   ├── cart.ts               # Store de panier local (productId + pointure → quantité)
│   └── i18n.ts               # Dictionnaire FR/EN, translate(), libellés de filtres
│
├── data/
│   └── catalog.json          # Contenu seed (produits, onboarding, livraison…)
│
├── public/images/            # Exports de la maquette Figma
├── public/icons/             # Icônes PWA 192 / 512
├── public/sw.js              # Service worker (cache pages publiques + hors ligne)
├── scripts/start.sh          # Lanceur (dev / build / prod / lint / check)
└── prototype/                # Ancienne version statique HTML/CSS/JS (référence)
```

### Couche de données (CMS-ready)

Tout le contenu affiché (produits, prix, descriptions, collections, catégories, marques,
slides du héros, promo, écrans d'onboarding, frais de livraison, bornes de filtres,
pagination) vient de **`lib/catalog.ts`** :

```ts
getCatalog(): Promise<Catalog>   // utilisé par les pages (async)
getCatalogSync(): Catalog        // pour les composants synchrones
```

Aujourd'hui le module retourne le seed `data/catalog.json`. **Aucune page ni composant ne
contient de produit, de prix ou de publicité en dur** : brancher le CMS revient à
remplacer le corps de `getCatalog()` par un `fetch` vers l'API admin. Les types
(`Catalog`, `Product`, `HeroSlide`, …) servent de contrat — voir la section
**Connexion au backend** pour le détail des endpoints et des formes de données.

> `getCatalogSync()` est une facilité temporaire (accueil rendu sans `await`). Elle devra
disparaître dès que la source sera distante.

`findProduct(id)` sert la fiche produit (`/produit/[id]`) ; le produit introuvable
renvoie un 404 (`notFound()`).

### PWA et onboarding

- `app/manifest.ts` expose `/manifest.webmanifest` (`display: standalone`, thème orange,
icônes `public/icons/`) ; `app/icon.png`, `app/favicon.ico` et `app/apple-icon.png`
fournissent les favicons.
- Au **premier lancement** en mode standalone (application installée) ou sur un écran
≤ 720 px, `components/OnboardingGate.tsx` affiche l'écran de lancement puis les
3 slides de `catalog.onboarding`. Le passage est mémorisé (`allz_onboarded`).
- `/bienvenue` rejoue l'onboarding à la demande (utile pour tester sans vider le stockage).
- Textes et images des slides sont dans le catalogue : l'admin peut les modifier sans
toucher au code.

**Service worker** (`public/sw.js`, enregistré par `PwaRegister` **en production
uniquement**, pour ne pas masquer les modifications en développement) :

| Requête | Stratégie |
| --- | --- |
| Pages publiques (`/`, `/boutique`, `/bienvenue`, `/hors-ligne`) | réseau d'abord, cache en secours |
| `/panier`, `/commande`, `/compte`, `/favoris` | réseau seulement — **jamais mises en cache** |
| `/_next/static/`, `/images/`, `/icons/`, manifeste | cache d'abord |
| `/api/` et requêtes non-GET | laissées au réseau (le back gère) |

Hors ligne, une page publique déjà visitée s'ouvre depuis le cache, sinon `/hors-ligne`
s'affiche avec un bouton **Réessayer**. Pour tester : `./scripts/start.sh build` puis
`./scripts/start.sh prod`, ouvrir le site, puis couper le réseau (DevTools → Network →
Offline) et naviguer. En développement, aucun service worker n'est enregistré.

### Internationalisation

- Dictionnaire typé dans `lib/i18n.ts` : `fr` et `en`, clés `MessageKey`.
- `LocaleProvider` expose `{ locale, setLocale, t, tv }` via un contexte React ;
  la langue est persistée dans `localStorage` (`allz-locale`) et appliquée sur
  `<html lang>`.
- Les textes éditoriaux du catalogue sont bilingues (`{ fr, en }`) et traduits par `tv`.
- Le sélecteur **FRA / ENG** du header est un vrai switch de langue (pas un décor).

### Page d'attente

- `app/[...slug]/page.tsx` capture **toutes** les routes non encore conçues et affiche
  l'écran de maintenance avec le chemin demandé (`force-dynamic`).
- `app/maintenance/page.tsx` est la route explicite, utilisée par les liens génériques
  (réseaux sociaux, connexion Apple/Google, etc.).
- Pour activer une page, il suffit de créer son dossier de route : la route explicite
  prend le pas sur le catch-all.

### Authentification et accès protégé

**La boutique est publique** : on peut parcourir l'accueil, la boutique, consulter une
fiche produit, filtrer et rechercher sans compte. Seules les **actions qui supposent un
compte** demandent une connexion : acheter (Ajouter au panier, Acheter maintenant),
ouvrir le panier, voir le paiement, ajouter aux favoris, accéder à l'espace client.

- `middleware.ts` protège `/panier`, `/favoris` et `/compte` en vérifiant la présence du
  cookie `allz_session`. Sans cookie : redirection vers `/connexion?next=…`, puis retour
  à la page demandée. Si la session est déjà enregistrée dans le navigateur, l'accès passe
  directement, sans repasser par le formulaire.
- `components/AuthProvider.tsx` expose `{ user, isAuthenticated, signIn, signUp, signOut }`.
  La session est conservée dans `localStorage` (`allz_user`) **et** dans le cookie (30 jours).
- `components/LoginForm.tsx` / `SignupForm.tsx` valident les champs, ouvrent la session puis
  renvoient vers `next` (par défaut `/boutique`). Si une session existe déjà, la page affiche
  « Connecté en tant que … » avec **Continuer** et **Se déconnecter**.
- Les favoris (`components/ProductCard.tsx` → `lib/favorites.ts`) exigent une session :
  sans compte, un clic sur le cœur renvoie vers la connexion.
- **Acheter suppose un compte.** Sur la fiche produit, « Acheter maintenant » et
  « Ajouter au panier » redirigent vers `/connexion?next=<page>` sans session ; le
  middleware protège `/panier`, `/commande` et `/commande/resultat`. Après connexion,
  l'utilisateur revient exactement là où il était.
- Le panier (`lib/cart.ts`) est stocké localement (`allz_cart`) : ajout depuis la fiche
  produit, quantités, suppression et totaux réels.

> **Démo.** La règle « compte obligatoire » est appliquée côté navigateur/middleware.
> Le backend devra la faire respecter sur ses endpoints (commande refusée sans session
> valide) : on ne sécurise jamais un achat avec du code client seul.

> **Démo, pas sécurité.** Aujourd'hui la session est simulée côté client : n'importe quel
> e-mail valide avec un mot de passe de 6 caractères ouvre une session, et le cookie est
> posé par JavaScript. Le backend doit valider les identifiants et poser un cookie
> `httpOnly` + `Secure` ; le middleware, lui, continuera de tester la présence de
> `allz_session`.

### Liens et formulaires

Aucun `href="#"` ni `action="#"` dans le code. Chaque bouton, lien ou formulaire pointe
vers une route réelle :

- pages existantes (`/`, `/boutique`, `/connexion`, `/inscription`) ;
- routes d'attente (`/favoris`, `/contact`, `/faq`, `/guide`, `/livraison`,
  `/conditions`, `/confidentialite`, `/mot-de-passe-oublie`, `/maintenance`) ;
- ou un formulaire client qui soumet vers `/maintenance` (`FormToMaintenance`).

La recherche du header est un formulaire `GET` vers `/boutique?q=…` : elle fonctionne
**sans JavaScript**.

---

## Pages déjà réalisées

| Route | Écran Figma | État | Contenu |
| --- | --- | --- | --- |
| `/` | Accueil (`1:2`) | ✅ | Carousel héro, marques, collections, produits populaires, bannière promo, catégories femme — tout alimenté par le catalogue |
| `/boutique` | Boutique (`2:78`) | ✅ | Filtres collection / types / couleurs / pointure (double range) / prix (double range), tri, recherche `?q=`, bouton Appliquer et Réinitialiser, état vide, pagination, sélecteur de langue, favoris, panier, compte |
| `/connexion` | Connexion (`75:3179`) | ✅ | Formulaire e-mail / mot de passe **fonctionnel** (session + redirection vers `next`), état « déjà connecté » avec déconnexion, options Apple et Google (→ maintenance), lien mot de passe oublié |
| `/inscription` | Inscription (`77:3293`) | ✅ | Formulaire de création de compte **fonctionnel** (nom, e-mail, mot de passe, CGU), options Apple et Google (→ maintenance), redirection vers `/verification` |
| `/verification` | Vérification (`29:84`) | ✅ | Code à 4 chiffres (saisie auto-avance, retour arrière, collage), e-mail affiché, **Renvoyer le code**, **Vérifier** → page `next` |
| `/produit/[id]` | Sélection d'élément (`84:3478`) | ✅ | Galerie, note et nombre d'avis, prix, pointures réelles du produit, quantité, carte promo, **Acheter maintenant** (→ `/commande`) et **Ajouter au panier**, description, « Vous pourriez aussi aimer » (3 produits + Voir plus) |
| `/panier` | — (déduit de la maquette) | ✅ | Lignes du panier (image, pointure, quantité), suppression, sous-total, frais de livraison, total, accès au paiement — protégé par session |
| `/commande` | Paiement (`107:433`) | ✅ | **Réservé aux comptes connectés** ; onglets **Mobile / Carte** (Orange Money, Mobile Money ou carte bancaire), coordonnées (préremplies si connecté), **code promo applicable/retirable**, récapitulatif (prix, frais, remise, total), validation des champs |
| `/commande/resultat?statut=succes\|echec` | Paiement valide (`112:720`) / échoué (`111:620`) | ✅ | Écran de confirmation vert ou rouge, **Retour à l'accueil** / **Réessayer**. Le statut viendra du retour du prestataire de paiement |
| `/bienvenue` | Launch + Onboarding 1-3 (`29:84`) | ✅ | Écran de lancement (logo) puis 3 slides, points de progression, **Suivant / Commencer / Passer** — affiché automatiquement au premier lancement mobile ou PWA |
| `/hors-ligne` | — | ✅ | Page affichée par le service worker sans réseau, bouton **Réessayer** |
| `/maintenance` + `/*` | — | ✅ | Écran d'attente localisé FR/EN, chemin demandé affiché, retour à l'accueil |

### Détail des filtres boutique

| Filtre | Comportement |
| --- | --- |
| Collection | Sélection unique (« Toutes » par défaut), liste `filterCollections` |
| Catégories | Multi-sélection (Femme, Homme, Enfant), liste `productCategories` |
| Types | Multi-sélection (Slip-on, Mocassins, Basket, Sneakers...), liste `types` |
| Gamme | Multi-sélection (entrée, milieu, haut, ultra haut de gamme), liste `tiers` |
| Couleurs | Multi-sélection, liste `colors` |
| Pointure | Liste déroulante (« Toutes les pointures » par défaut) bornée par `sizeRange` + `sizeStep` |
| Recherche | `?q=` filtré sur le nom, la collection, les catégories et les types |
| Pagination | Calculée depuis `pageSize` (6 produits par page dans le seed) |

---

## Connexion au backend — guide pour l'équipe back

Le frontend est déjà structuré pour recevoir une API : **aucun composant ne contient de
données en dur**. Tout passe par un point unique, `lib/catalog.ts`. Cette section est le
contrat à respecter pour brancher le back sans retoucher les pages.

### 0. Règle d'or

| Ce que le front attend | Ce qu'il ne veut pas |
| --- | --- |
| JSON brut, typé, en `camelCase` | du HTML (jamais de page d'erreur en HTML) |
| Prix **entiers en FCFA** (`15000`) | `"15 000 FCFA"` — le front formate via `formatCfa()` |
| Contenus bilingues `{ fr, en }` | du français uniquement |
| Identifiants **stables** (`slug`) | des libellés comme clé primaire |
| URLs d'images absolues (CDN) | `/images/…` relatif, du base64 |
| `200` + `null` pour un vide légitime | `404` pour une liste vide |

### 1. Le contrat de données

Les types de `lib/catalog.ts` **sont** le contrat — le back doit produire exactement ces
formes :

```ts
type LocalizedText = { fr: string; en: string };

type Product = {
  id: string;              // slug stable, ex. "air-force-1" (utilisé dans les URLs)
  name: string;
  priceCfa: number;        // entier, en FCFA, sans décimales
  image: string;           // URL absolue
  alt: string;             // texte alternatif (obligatoire, accessibilité + SEO)
  rating: number;          // 0 → 5, une décimale
  reviews: number;         // nombre d'avis
  collection: string;      // clé de collection
  types: string[];         // types de produit
  colors: string[];        // couleurs disponibles
  sizes: number[];         // pointures EU disponibles, entiers croissants
  popular?: boolean;       // mise en avant accueil ("Les plus populaires")
};

type HeroSlide   = { image: string; title: LocalizedText; sub: LocalizedText; href: string };
type Brand       = { src: string; size: number; alt: string };   // size = largeur d'affichage px

type Catalog = {
  heroSlides: HeroSlide[];
  brands: Brand[];
  homeCollections: { src: string; label: string }[];
  categories: { src: string; label: string; left: boolean }[];
  promo: { image: string; title: LocalizedText; sub: LocalizedText; href: string };
  filterCollections: string[];      // collections proposées dans les filtres
  types: string[];                  // valeurs de la facette "Types"
  colors: string[];                 // valeurs de la facette "Couleur"
  sizeRange:  { min: number; max: number };   // bornes du double range pointure
  priceRange: { min: number; max: number };   // bornes du double range prix
  sizeStep?: number;                // pas du curseur pointure (défaut 1)
  priceStep?: number;               // pas du curseur prix (défaut 500)
  pageSize: number;                 // produits par page
  products: Product[];
};
```

Exemple de produit valide :

```json
{
  "id": "air-force-1",
  "name": "Air Force 1",
  "priceCfa": 15000,
  "image": "https://cdn.allz.example/products/air-force-1.webp",
  "alt": "Air Force 1 blanche",
  "rating": 4.8,
  "reviews": 360,
  "collection": "chaussures",
  "types": ["basket", "homme", "femme"],
  "colors": ["blanc"],
  "sizes": [39, 40, 41, 42, 43, 44, 45],
  "popular": true
}
```

> **Recommandation : passer des libellés aux slugs.** Aujourd'hui `types`, `colors` et
> `collection` contiennent des libellés français (`"Mocassins"`, `"Chaussures"`), et le
> front les traduit via la table `valueLabels` de `lib/i18n.ts`. Le back devrait exposer
> des **clés techniques stables** (`mocassins`, `chaussures`, `noir`) accompagnées d'un
> dictionnaire de libellés :
>
> ```json
> { "colors": [ { "slug": "noir", "label": { "fr": "Noir", "en": "Black" } } ] }
> ```
>
> Ainsi, renommer un libellé côté admin ne casse ni les filtres ni les URLs. `valueLabels`
> devient alors inutile et peut être supprimé.
>
> **Séparer `types` et l'audience.** Aujourd'hui `types` mélange type de produit
> (`basket`, `mocassins`) et public (`homme`, `femme`, `enfant`). Un champ `audience`
> distinct est recommandé ; en attendant, l'API peut conserver la fusion pour rester
> compatible avec l'écran actuel.

### 2. Endpoints à exposer

| Méthode | Chemin | Consommé par | Réponse attendue |
| --- | --- | --- | --- |
| `GET` | `/api/catalog` | bootstrap complet (`getCatalog`) | objet `Catalog` |
| `GET` | `/api/home` | accueil (variante allégée) | `heroSlides`, `brands`, `homeCollections`, `categories`, `promo`, `products` populaires |
| `GET` | `/api/products` | boutique | `{ items, page, perPage, total, totalPages, facets }` |
| `GET` | `/api/products/{id}` | fiche produit (à venir) | un `Product` + galerie, description, stock |
| `GET` | `/api/collections` | filtres | `[{ slug, label: { fr, en } }]` |
| `GET` | `/api/filters` | facettes seules | `{ collections, types, colors, sizeRange, priceRange }` |
| `POST` | `/api/auth/register` | `/inscription` | `201 { user }` |
| `POST` | `/api/auth/login` | `/connexion` | `200 { user }` + cookie de session |
| `POST` | `/api/auth/logout` | header | `204` |
| `POST` | `/api/auth/forgot-password` | `/mot-de-passe-oublie` | `202` (toujours, même e-mail inconnu) |
| `GET` | `/api/auth/me` | header (icône compte) | `200 { user }` ou `401` |
| `GET/POST/PATCH/DELETE` | `/api/cart`, `/api/favorites` | panier / favoris | panier ou favoris complet à chaque mutation |
| `POST` | `/api/newsletter` | footer | `202` |

### 3. Sémantique exacte des filtres boutique

C'est ce que `components/Shop.tsx` applique aujourd'hui côté client. L'API doit produire
**le même résultat** si le filtrage passe côté serveur :

| Paramètre | Type | Sémantique |
| --- | --- | --- |
| `q` | string | insensible à la casse ; cherché dans `name`, `alt`, `types`, `colors` |
| `collection` | slug | égalité stricte ; absent ou `all` = pas de restriction |
| `types` | `slug,slug` | **OU** : le produit doit avoir **au moins un** des types demandés |
| `colors` | `slug,slug` | **OU** : au moins une couleur demandée |
| `sizeMin` / `sizeMax` | int | **chevauchement** : `min(sizes) <= sizeMax` ET `max(sizes) >= sizeMin` |
| `priceMin` / `priceMax` | int | **inclusif** : `priceMin <= priceCfa <= priceMax` |
| `page` / `perPage` | int | 1-indexé ; `perPage` plafonné (60 max conseillé) |
| `sort` | enum | `popular` (défaut), `price_asc`, `price_desc`, `newest` |

Un produit sans pointure (`sizes` vide) est **toujours exclu** de la boutique.

Réponse de `/api/products` :

```json
{
  "items": [ /* Product[] */ ],
  "page": 1,
  "perPage": 6,
  "total": 42,
  "totalPages": 7,
  "facets": {
    "collections": [ { "slug": "chaussures", "count": 42 } ],
    "types":  [ { "slug": "basket", "count": 12 } ],
    "colors": [ { "slug": "noir", "count": 20 } ]
  }
}
```

Les `count` permettent d'afficher les facettes sans requête supplémentaire.

### 3 bis. Réglages éditables par l'admin

Ces valeurs pilotent directement les curseurs ; l'admin doit pouvoir les changer depuis
son CMS, sans redéploiement. Elles sont normalisées côté front (`normalizeCatalog` dans
`lib/catalog.ts`), donc un payload incomplet ne casse pas l'interface.

| Réglage | Champ API | Type | Règle / défaut |
| --- | --- | --- | --- |
| Pointure min / max | `sizeRange.min` / `sizeRange.max` | entiers (EU) | `min < max` ; défaut : extrêmes des `product.sizes` |
| Pas du curseur pointure | `sizeStep` | entier ≥ 1 | défaut `1` |
| Prix min / max | `priceRange.min` / `priceRange.max` | entiers FCFA | `min < max` ; défaut : extrêmes des `priceCfa` |
| Pas du curseur prix | `priceStep` | entier ≥ 1 | défaut `500` |
| Produits par page | `pageSize` | entier ≥ 1 | défaut `6` |
| Facettes | `filterCollections`, `productCategories`, `types`, `tiers`, `colors` | `string[]` | défaut `[]` (l'admin y ajoute / retire des valeurs) |
| Gamme d'un produit | `products[].tier` | `entree` \| `milieu` \| `haut` \| `ultra` | étiquette « Certified » or pour `ultra`, bleue pour `haut` |
| Champs produit | `products[].categories`, `.types`, `.colors`, `.sizes`, `.tier` | `string[]` / `number[]` | tous requis à l'enregistrement : ce sont les valeurs des filtres boutique |
| Frais de livraison | `checkout.deliveryFee` | entier FCFA ≥ 0 | affiché sur `/panier` et `/commande` ; défaut `300` |
| Code promo | `checkout.promo.code` | chaîne | comparé en majuscules ; vide = aucun code accepté |
| Remise du code | `checkout.promo.percent` | entier 0-100 | appliqué au sous-total ; défaut `0` |
| Seuil du code | `checkout.promo.minSubtotal` | entier FCFA ≥ 0 | sous lequel le code est refusé |
| Slide d'onboarding | `onboarding[]` | `{ image, title: {fr,en}, sub: {fr,en} }[]` | 3 slides attendues pour l'écran de lancement mobile / PWA |
| Description produit | `products[].description` | `{ fr, en }` | affichée sur la fiche produit ; texte de repli : `alt` |

Validation à faire côté CMS :

1. **entiers uniquement** — pas de décimales, pas de `"15 000"`.
2. `min < max` ; sinon le front retombe sur les extrêmes réels des produits.
3. Les bornes doivent **englober tous les produits publiés** : avec `priceRange.max` à
   25 000, un article à 30 000 devient invisible dès que l'utilisateur bouge le curseur
   prix. Le CMS devrait signaler ce cas à l'admin.
4. `sizeStep` / `priceStep` doivent diviser proprement l'amplitude, sinon la dernière
   graduation est arrondie.

> Comportement du front : un curseur laissé sur ses bornes **ne filtre rien**. Un produit
> hors bornes reste donc visible au chargement, et n'est exclu qu'après une interaction
> explicite avec le curseur concerné.

### 4. Images et médias

- Toujours des **URLs absolues** (`https://cdn…`) : le front les rend directement.
- Fournir `width` et `height` (ou `aspectRatio`) par image pour permettre `next/image`
  sans décalage de mise en page — c'est la seule chose qui bloque aujourd'hui.
- Formats servis : AVIF/WebP, redimensionnement à la volée (`?w=400`), jamais de base64.
- `alt` obligatoire sur chaque image de produit, de collection et de bannière.

### 5. Authentification

- **Session par cookie `httpOnly` + `Secure` + `SameSite=Lax`** plutôt qu'un JWT stocké
  en `localStorage` : le front utilise des Server Components, les cookies sont envoyés
  automatiquement et le token reste inaccessible au JavaScript.
- **Contrat avec le middleware** : `middleware.ts` considère l'utilisateur connecté si le
  cookie `allz_session` est présent. Le back doit donc poser ce cookie exactement sous ce
  nom (durée conseillée : 30 jours, `Max-Age`), et le supprimer au logout. Si vous préférez
  un autre nom, il suffit de changer `SESSION_COOKIE` dans `lib/session.ts`.
- Corps de requête : `{ email, password }` (login) et `{ name, email, password, acceptedTerms }`
  (register).
- Réponse utilisateur : `{ id, name, email, createdAt? }` — **jamais** de hash ni de token
  dans le JSON.
- OAuth Apple / Google : redirection serveur, ou `GET /api/auth/oauth/{provider}?returnTo=/boutique`.
- Protéger les mutations par un jeton CSRF si la session est en cookie.

### 6. Panier, commande et paiement

- Le panier (`lib/cart.ts`) est local : `[{ productId, size, quantity }]` dans
  `localStorage` (`allz_cart`). Une ligne = un produit + une pointure ; la même paire
  ajoutée deux fois incrémente la quantité. Prévoir des endpoints utilisables
  **anonymement** (panier par cookie) puis fusionnés à la connexion.
- Chaque mutation (`POST`, `PATCH`, `DELETE`) doit renvoyer le panier complet recalculé
  (`{ items: [{ productId, size, quantity, unitPriceCfa }], subtotalCfa, deliveryFeeCfa, count }`)
  pour éviter les désynchronisations.
- Le prix unitaire fait foi côté serveur : ne jamais accepter un prix envoyé par le client.
- **Commande** (`/commande`) : le formulaire envoie `{ customer: { name, email, phone },
  items: [{ productId, size, quantity }], payment: "orange" | "mobile", promoCode? }`.
  Le total (`subtotal + checkout.deliveryFee - remise`) doit être **recalculé côté serveur**
  avant d'appeler l'opérateur, y compris la règle `checkout.promo`
  (`code`, `percent`, `minSubtotal`) : un client peut toujours trafiquer le code promo,
  la quantité ou le prix affiché.
- **Compte obligatoire** : l'achat est déjà bloqué côté front (boutons + middleware),
  mais les endpoints de commande/panier doivent vérifier la session et le rôle côté serveur.
  Ne jamais faire confiance au cookie posé par JavaScript de la démo.
- **Paiement mobile money** : déclencher une demande de paiement (Orange Money / MTN MoMo)
  puis rediriger le navigateur vers `/commande/resultat?statut=succes` ou `?statut=echec`.
  Le front affiche déjà les deux écrans ; ne jamais se fier au seul retour navigateur pour
  valider une commande — un webhook opérateur doit marquer la commande payée.
  Aujourd'hui la soumission vide le panier et affiche l'écran de succès (aucune API).

### 7. Variables d'environnement (côté front)

```bash
CMS_API_URL=https://api.allz.example     # peut être interne, jamais exposée au navigateur
CMS_API_TOKEN=                           # secret serveur : JAMAIS préfixé NEXT_PUBLIC_
NEXT_PUBLIC_SITE_URL=https://allz.example
```

Règle : toute valeur préfixée `NEXT_PUBLIC_` est visible dans le bundle navigateur. Le
front n'appelle l'API que depuis le serveur (Server Components / Route Handlers) ; si un
appel navigateur est nécessaire, passer par une route proxy `app/api/*`.

### 8. Brancher le front (une seule fonction à changer)

`lib/catalog.ts` est le point de bascule. Aujourd'hui :

```ts
const catalog = seed as Catalog;
export async function getCatalog(): Promise<Catalog> { return catalog; }
```

Demain :

```ts
const API = process.env.CMS_API_URL;

export async function getCatalog(): Promise<Catalog> {
  if (!API) return seed as Catalog;              // dev sans backend
  const res = await fetch(`${API}/api/catalog`, {
    headers: { Authorization: `Bearer ${process.env.CMS_API_TOKEN}` },
    next: { revalidate: 60, tags: ["catalog"] }, // ISR 60 s + invalidation ciblée
  });
  if (!res.ok) throw new Error(`CMS ${res.status} ${res.statusText}`);
  return (await res.json()) as Catalog;
}
```

Puis, pour invalider immédiatement après une publication côté admin :

```ts
// app/api/revalidate/route.ts (à protéger par un secret partagé)
import { revalidateTag } from "next/cache";
export async function POST() {
  revalidateTag("catalog");
  return Response.json({ ok: true });
}
```

Le CMS appelle `POST https://allz.example/api/revalidate` (webhook) → le site se met à jour
sans redéploiement.

**Deux points d'adaptation front sont à prévoir** quand le back arrive :

1. `app/page.tsx` utilise aujourd'hui `getCatalogSync()` (retour immédiat, aucun `await`).
   Un appel HTTP ne pouvant pas être synchrone, il faudra rendre le composant `async` et
   passer à `await getCatalog()`, puis supprimer `getCatalogSync` de `lib/catalog.ts`.
   C'est un changement de 3 lignes, mais à ne pas oublier.
2. Quand le filtrage passera côté serveur, `Shop` lira ses filtres depuis `searchParams`
   (comme il le fait déjà pour `?q=`) au lieu de filtrer le tableau `products` en mémoire.
   Tant que le catalogue reste petit (< ~500 produits), servir l'objet complet et filtrer
   côté client est acceptable et déjà en place : aucune urgence.

Si le back n'est pas prêt, `getCatalog()` continue de retourner le seed : le front ne casse
pas, il affiche simplement les données de démonstration.

### 9. Erreurs et statuts

Format unique, toujours du JSON :

```json
{ "error": { "code": "INVALID_CREDENTIALS", "message": "E-mail ou mot de passe incorrect", "fields": { "email": "…" } } }
```

| Statut | Usage |
| --- | --- |
| `400` | requête malformée (JSON invalide, paramètre inconnu) |
| `401` | non authentifié / session expirée |
| `403` | authentifié mais interdit |
| `404` | ressource inexistante (produit supprimé) |
| `422` | validation métier (champ invalide, taille hors stock) |
| `429` | rate limit (`Retry-After` renseigné) |
| `5xx` | erreur interne — message générique, détails dans les logs serveur |

Ne jamais renvoyer de stack trace ni de message SQL au client.

### 10. Performance et cache

- `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` sur les lectures publiques.
- `ETag` / `If-None-Match` sur `/api/products` et `/api/catalog`.
- Temps de réponse cible : **< 300 ms** en lecture, **< 800 ms** pour les mutations.
- Pagination obligatoire : ne jamais renvoyer tout le catalogue sur `/api/products`.
- Rate limit sur `/api/auth/*` (ex. 10 tentatives / 15 min / IP + e-mail).

### 11. Ordre de livraison conseillé

| Phase | Livrable back | Pages front débloquées |
| --- | --- | --- |
| 1 | `GET /api/catalog` + `/api/products` (lecture seule) | accueil et boutique sur données réelles |
| 2 | `GET /api/products/{id}`, collections, facettes | fiche produit, listings homme/femme/enfants |
| 3 | Auth (register, login, logout, me, forgot-password) | `/connexion`, `/inscription`, `/compte` |
| 4 | Panier + favoris (anonyme puis fusionnés) | `/panier`, `/favoris` |
| 5 | Commandes, livraison, paiement, webhook transporteur | tunnel de commande |
| 6 | Contenus éditoriaux (FAQ, guide, CGU, confidentialité, livraison) | pages statiques restantes |

### 12. Recette — critères d'acceptation

- [ ] `GET /api/catalog` renvoie un objet conforme au type `Catalog` (aucun champ manquant).
- [ ] Les filtres serveur donnent **exactement** le même résultat que le filtrage client
      actuel sur le seed (jeu de tests golden : 6 produits, 7 combinaisons de filtres).
- [ ] `priceCfa`, `sizes`, `rating`, `reviews` sont des nombres, pas des chaînes.
- [ ] Toutes les images ont une URL absolue, un `alt`, et des dimensions.
- [ ] Tous les textes éditoriaux ont `fr` **et** `en`.
- [ ] Les endpoints protégés répondent `401` sans cookie de session, jamais `500`.
- [ ] Aucune réponse d'erreur en HTML (le front affiche `error.message`).
- [ ] `npm run build` passe avec `CMS_API_URL` pointé sur l'environnement de recette.

---

## Ce qui reste à faire

### Backend

- [ ] Implémenter le contrat décrit ci-dessus (voir **Connexion au backend**).
- [ ] Modèle de contenu : produits, variantes (pointure/couleur/stock), collections,
      catégories, marques, bannières, promotions.
- [ ] Brancher `getCatalog()` sur l'API et ajouter `getProduct()`, `getCollection()`.
- [ ] Exposer dans l'admin les réglages de filtres : `sizeRange`, `priceRange`,
      `sizeStep`, `priceStep`, `pageSize` et les facettes (voir **3 bis**).
- [ ] Webhook de revalidation (`revalidateTag`) après publication côté admin.
- [ ] Normaliser les images (dimensions + slugs) pour passer à `next/image`.

### Pages / parcours à concevoir

- [x] **Fiche produit** (`/produit/[id]`) : galerie, pointures, quantité, description, produits liés.
- [x] **Panier** (`/panier`) : lignes, quantités, suppression, frais de livraison, total.
- [x] **Tunnel de commande** : coordonnées, Orange Money / Mobile Money, confirmation.
- [ ] **Paiement réel** : appeler l'API opérateur (Orange Money / MTN MoMo), renvoyer
      `/commande/resultat?statut=succes|echec` depuis le serveur, sécuriser par webhook.
- [ ] **Code promo** : revalider `checkout.promo` côté serveur (le front le vérifie déjà
      pour l'affichage, mais un code unique en catalogue ne suffit pas en production :
      prévoir codes multiples, dates, quotas d'utilisation).
- [ ] **Compte obligatoire** : faire respecter l'authentification sur les endpoints de
      commande et de panier, pas seulement dans le middleware Next.
- [ ] **Guide des tailles** et **avis clients** sur la fiche produit.
- [ ] **Favoris** (`/favoris`) : page dédiée et persistance réelle (aujourd'hui local/visuel).
- [ ] **Compte client** (`/compte`) : commandes, adresses, informations.
- [ ] **Contenus** : `/contact`, `/faq`, `/guide`, `/livraison`, `/conditions`,
      `/confidentialite`, `/mot-de-passe-oublie`.
- [ ] **Pages de listing** `/homme`, `/femme`, `/enfants` (liens de nav) ou ancres
      `/boutique#homme` déjà en place côté filtres.

### Authentification

- [x] Boutique publique ; `/panier`, `/favoris` et `/compte` exigent une session
      (middleware + cookie), redirection vers `/connexion?next=…` sinon.
- [x] Formulaires de connexion et d'inscription fonctionnels (session locale de démonstration).
- [ ] Remplacer la session simulée par `/api/auth/*` : validation réelle, cookie `httpOnly`,
      `GET /api/auth/me` pour hydrater `AuthProvider`.
- [ ] OAuth Apple / Google (boutons actuellement en maintenance).
- [ ] Réinitialisation de mot de passe.

### Qualité & production

- [x] **PWA** : manifeste + service worker (cache pages publiques, page hors ligne).
- [ ] **Bannière d'installation** PWA (`beforeinstallprompt`) et retour de mise à jour
      du service worker (nouvelle version disponible → recharger).
- [ ] Passer les images du catalogue à `next/image` (dimensions à ajouter au modèle).
- [ ] Tests : unitaires (filtres de la boutique, `formatCfa`, i18n) et E2E du parcours d'achat.
- [ ] SEO avancé : `sitemap.ts`, `robots.ts`, données structurées `Product`, Open Graph.
- [ ] Analytics / monitoring (erreurs, Core Web Vitals) une fois l'hébergement choisi.
- [ ] Accessibilité : audit clavier et lecteur d'écran sur les double ranges et le carousel.

---

## Vérifications

```bash
./scripts/start.sh check     # lint + tsc --noEmit + build
```

État actuel : **0 erreur ESLint** (23 avertissements `@next/next/no-img-element`,
volontaires tant que les dimensions d'images ne sont pas normalisées côté CMS),
**0 erreur TypeScript**, **build OK** sur les 17 routes (`/`, `/boutique`,
`/produit/[id]`, `/panier`, `/commande`, `/commande/resultat`, `/bienvenue`,
`/hors-ligne`, `/connexion`, `/inscription`, `/verification`, `/maintenance`, `/*`,
`manifest.webmanifest`, icônes et `/apple-icon.png`).

La barre d'onglets mobile (Accueil / Boutique / Panier / Compte) est montée dans
le layout et ne s'affiche qu'en dessous de 720 px. Le paiement propose les onglets
**Mobile** (Orange Money / MTN MoMo) et **Carte** (numéro, expiration, CVV). Le fond
`public/images/background.png` est appliqué au `body` et transparaît sous les
surfaces blanches translucides.

Contrôles manuels effectués sur le serveur de développement : `/commande`,
`/commande/resultat` et `/panier` renvoient bien `307` vers
`/connexion?next=…` sans session ; `/hors-ligne` et `/sw.js` répondent `200`
(`application/javascript`). Le rendu mobile/PWA et le cache hors ligne restent à
valider dans un navigateur.

---

## Maquette Figma

| Frame | Écran | Node |
| --- | --- | --- |
| Allz S | Accueil | `1:2` |
| Allz S | Boutique | `2:78` |
| Allz S | Connexion | `75:3179` |
| Allz S | Inscription | `77:3293` |
| Allz S | Sélection d'élément (fiche produit) | `84:3478` |
| Allz S | Paiement | `107:433` |
| Allz S | Paiement échoué | `111:620` |
| Allz S | Paiement valide | `112:720` |
| Allz S | Mobile / PWA : launch, onboarding, accueil, boutique, panier, fiche, paiement, vérification | `29:84` (37:393, 40:441, 46:682, 46:710) |

Les images exportées de la maquette sont dans `public/images/` (onboarding, logos
Orange Money / MTN MoMo inclus).

## Historique

`prototype/` contient la première version statique (HTML/CSS/JS) conservée comme
référence visuelle ; elle n'est pas servie par l'application Next.js.
