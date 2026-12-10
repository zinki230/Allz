# Allz — Spécification du CMS

> Ce document décrit **tout ce que le back-office (CMS / API admin) doit fournir** pour
> alimenter le frontend actuel, sans redéploiement et sans contenu codé en dur.
> Il s'appuie sur la couche de données réelle du projet : `data/catalog.json` →
> `lib/catalog.ts`. Chaque champ listé ici est lu par l'interface ; chaque écran listé
> correspond à un besoin fonctionnel déjà présent côté site.

---

## 1. Principes directeurs

| Principe | Conséquence pour le CMS |
| --- | --- |
| **Source unique** | Le site ne fait que lire. Toute modification passe par le CMS puis par `getCatalog()`. |
| **Aucune valeur en dur** | Titres, sous-titres, images, liens, collections, tailles, pointures, couleurs, gammes : tout est éditable. |
| **Bilingue FR / EN** | Chaque champ texte destiné au public est un objet `{ fr, en }`. |
| **CMS-ready** | Le contrat ci-dessous peut être exposé par n'importe quelle API : le front attend un JSON de la forme de `Catalog`. |
| **Publication maîtrisée** | Le CMS pousse, le front invalide le cache (`revalidateTag`). Aucun redéploiement ne doit être nécessaire. |
| **Images définies par le CMS** | Tout visuel est une URL (`/images/...` ou CDN). Aucune image n'est générée ou décidée par le front. |

---

## 2. Rôles et permissions

| Rôle | Droits |
| --- | --- |
| **Super administrateur** | Tout : produits, taxonomies, contenus, commandes, clients, avis, réglages, utilisateurs admin. |
| **Éditeur catalogue** | Produits, images, taxonomies (catégories, types, collections, couleurs, gammes), pointures. Pas d'accès aux commandes ni aux réglages de paiement. |
| **Éditeur de contenu** | Accueil (hero, marques, collections rondes, tuiles catégories, promo), onboarding, onboarding PWA, pages éditoriales, annonces / promotions / publicités et pop-up (voir §7). Pas d'accès aux produits. |
| **Gestionnaire de commandes** | Lecture et mise à jour des statuts de commande, coordonnées clientes, export. Pas d'édition de prix ni de contenu. |
| **Modérateur d'avis** | Validation, refus et réponse aux avis. |
| **Lecteur / support** | Lecture seule. |
| **Partenaire** | Compte **créé par l'admin**, sans accès au back-office : consulte uniquement son lien, son code et ses commissions (voir §8). |

Exigences minimum : comptes nominatifs, mot de passe fort + 2FA pour les rôles sensibles,
journal d'audit (qui a modifié quoi et quand), déconnexion automatique.

---

## 3. Taxonomies et filtres (gérés dans l'admin)

Toutes ces listes alimentent **autant le formulaire produit que les filtres de la
boutique**. Ajouter/retirer une valeur doit être immédiat et sans code.

### 3.1 Collections — `filterCollections: string[]`

| Règle | Détail |
| --- | --- |
| Usage | Puce « Collections » de la boutique (`/boutique`), choix unique + « Toutes ». |
| Contenu attendu | `Chaussures`, `Barbouches`, `Pulls`, `Talons`, `Chemises`… |
| Contrainte | Chaque produit porte **exactement une** collection, prise dans cette liste. |
| Suppression | Refusée si un produit utilise la valeur (réaffectation obligatoire), ou dépublication automatique avec avertissement. |
| Ordre | L'ordre du tableau définit l'ordre d'affichage des filtres. |

### 3.2 Catégories d'acheteur — `productCategories: string[]`

| Règle | Détail |
| --- | --- |
| Valeurs de référence | `Femme`, `Homme`, `Enfant` |
| Usage | Groupe « Catégories » de la boutique, ancres `/boutique#femme`, `#homme`, `#enfants` et liens du footer. |
| Côté produit | `product.categories: string[]` — multi-sélection, **au moins une valeur obligatoire**. |
| Traduction | Le libellé est traduit par `lib/i18n.ts` (`valueLabels`). Une nouvelle valeur non traduite s'affiche telle quelle en EN : le CMS doit permettre de saisir `fr` + `en`. |
| Suppression | Refusée tant qu'un produit publié y est rattaché. |

### 3.3 Types d'articles — `types: string[]`

| Règle | Détail |
| --- | --- |
| Valeurs de référence | `Slip-on`, `Mocassins`, `Basket`, `Sneakers` |
| Important | Les catégories (Femme / Homme / Enfant) **ne doivent plus** figurer dans `types` : ce sont deux concepts distincts depuis la séparation. |
| Côté produit | `product.types: string[]` — multi-sélection, au moins un type. |
| Usage | Filtre « Types », affichage sous le nom du produit (fiche + cartes), recherche `?q=`. |
| Suppression | Refusée si utilisé par un produit publié. |

### 3.4 Couleurs — `colors: string[]`

| Règle | Détail |
| --- | --- |
| Usage | Filtre « Couleur » (cases à cocher), fiches produits. |
| Contrainte | `product.colors: string[]` — au moins une couleur, valeurs **strictement** issues de la liste. |
| Traduction | Libellé FR/EN (le front traduit les couleurs connues). |
| Extension souhaitable | Le CMS devrait associer un code hexadécimal par couleur pour afficher une pastille (le front actuel affiche des cases à cocher). |
| Suppression | Refusée si utilisée par un produit publié. |

### 3.5 Gammes — `tiers: ("entree" | "milieu" | "haut" | "ultra")[]`

| Valeur | Libellé FR | Libellé EN | Étiquette « Certified » |
| --- | --- | --- | --- |
| `entree` | Entrée de gamme | Entry tier | aucune |
| `milieu` | Milieu de gamme | Mid tier | aucune |
| `haut` | Haut de gamme | High-end | **bleue** (`#1877f2`) |
| `ultra` | Ultra haut de gamme | Ultra high-end | **or** (`#d4a219`) |

| Règle | Détail |
| --- | --- |
| Côté produit | `product.tier` — **une seule valeur obligatoire** à l'enregistrement. |
| Affichage | Étiquette style badge vérifié Facebook : sur l'image des cartes produits et à côté du titre de la fiche. |
| Personnalisation | La liste des gammes est éditable, mais la couleur du badge est déterminée par la valeur (`haut` = bleu, `ultra` = or). Si de nouvelles gammes sont ajoutées, prévoir un champ « badge : aucun / bleu / or ». |
| Suppression | Une gamme utilisée ne peut pas être supprimée sans réaffectation. |

### 3.6 Pointures — `sizeRange` + `sizeStep`

| Champ | Type | Règle | Défaut |
| --- | --- | --- | --- |
| `sizeRange.min` | entier | `min < max`, pointure EU | extrême bas des produits |
| `sizeRange.max` | entier | englobe toutes les pointures publiées | extrême haut des produits |
| `sizeStep` | entier ≥ 1 | pas du menu déroulant | `1` |

| Règle | Détail |
| --- | --- |
| Usage | Le filtre « Pointure » est une **liste déroulante** générée de `min` à `max` par pas de `sizeStep`, plus « Toutes les pointures ». |
| Côté produit | `product.sizes: number[]` — au moins une pointure, toutes dans `[min, max]`. |
| Piège | Un produit avec une pointure hors bornes devient invisible dès qu'un filtre pointure est utilisé : le CMS doit **avertir** l'admin. |
| Alternative | Une liste explicite de pointures (ajout/retrait manuel) est possible si le métier le demande, mais le contrat actuel est bornes + pas. |

### 3.7 Notes sur `priceRange` / `priceStep`

Le filtre prix a été **retiré** de la boutique. Ces champs restent présents dans le
catalogue mais ne pilotent plus aucun filtre : le CMS peut les masquer, les conserver
pour un futur tri, ou les supprimer du contrat (le front les normalise sans les utiliser).

---

## 4. Produit — schéma complet exigé à l'enregistrement

Chaque produit doit être enregistré avec **toutes les valeurs de filtres** de la boutique.
Un produit incomplet ne doit pas pouvoir être publié.

| Champ | Type | Obligatoire | Règles / usage |
| --- | --- | --- | --- |
| `id` | slug `[a-z0-9-]` | ✅ | Unique et **immuable une fois publié** : il forme l'URL `/produit/{id}`. |
| `name` | string | ✅ | Nom affiché (cartes, fiche, panier, recherche). |
| `priceCfa` | entier > 0 | ✅ | Prix en FCFA, sans décimale ni séparateur. Affiché « 18 500 FCFA ». |
| `image` | URL | ✅ | Visuel principal. Carré de préférence (les visuels actuels sont en 1500×1500 px). |
| `alt` | string | ✅ | Texte alternatif (accessibilité + repli de description). |
| `description` | `{ fr, en }` | ⬜ | Fiche produit. Repli : `alt`. |
| `gallery` | URL[] | ⬜ | Galerie de la fiche ; si absente, seule `image` est utilisée. |
| `rating` | nombre 0–5 | ✅ | Note affichée (1 décimale). |
| `reviews` | entier ≥ 0 | ✅ | Nombre d'avis affiché (compteur). |
| `collection` | string | ✅ | Doit appartenir à `filterCollections`. |
| `categories` | string[] | ✅ | Catégories d'acheteur, ≥ 1 valeur issue de `productCategories`. |
| `types` | string[] | ✅ | Types d'articles, ≥ 1 valeur issue de `types`. |
| `colors` | string[] | ✅ | ≥ 1 couleur issue de `colors`. |
| `sizes` | entier[] | ✅ | ≥ 1 pointure, comprise dans `sizeRange`. |
| `tier` | `entree` \| `milieu` \| `haut` \| `ultra` | ✅ | Gamme ; pilote l'étiquette Certified. |
| `popular` | booléen | ⬜ | Affiche le produit dans « Les plus populaires » de l'accueil. |

### 4.1 Écran « Créer / modifier un produit »

Doit contenir, dans cet ordre :

1. **Informations générales** — nom, slug (généré puis verrouillé), marque interne si
   ajoutée plus tard.
2. **Prix** — FCFA, entier.
3. **Classement** — collection (liste), catégories (cases), types (cases), gamme (liste),
   couleur(s) (cases), pointures (cases issues des bornes), produit populaire (interrupteur).
4. **Médias** — image principale + galerie, glisser-déposer, recadrage carré, texte alt
   obligatoire pour chaque image.
5. **Description FR / EN** — deux zones de texte, compteur de caractères.
6. **Avis** — note moyenne et nombre d'avis affichés (valeurs de démonstration tant que
   les avis réels ne sont pas branchés).
7. **Publication** — brouillon / publié / archivé, date de publication programmée.
8. **Aperçu** — rendu carte + fiche avant publication.

Actions attendues : enregistrer, enregistrer et dupliquer, prévisualiser, dépublier,
supprimer, historique des versions (qui, quand, quoi).

---

## 5. Contenus éditoriaux de l'accueil

### 5.1 Carrousel principal — `heroSlides[]`

| Champ | Type | Règle |
| --- | --- | --- |
| `image` | URL | Paysage, 16:9 minimum (seed : 1440 px de large) |
| `title` | `{ fr, en }` | Titre principal |
| `sub` | `{ fr, en }` | Sous-titre |
| `href` | route interne | Lien du bouton CTA, doit exister (`/boutique`, `/produit/...`) |

Recommandation : 3 à 5 slides, ordre éditable, activation/désactivation par slide,
date de début/fin pour les campagnes.

### 5.2 Bandeau des marques — `brands[]`

| Champ | Type | Règle |
| --- | --- | --- |
| `src` | URL | Logo **PNG transparent** |
| `size` | entier | Hauteur d'affichage en px (seed : 97 à 127) |
| `alt` | string | Nom de la marque (obligatoire) |

Le bandeau défile en boucle continue : prévoir au minimum 4 logos, l'ordre est celui du
tableau. Le CMS doit pouvoir ajouter/retirer/réordonner les marques.

### 5.3 Collections rondes — `homeCollections[]`

| Champ | Type | Règle |
| --- | --- | --- |
| `src` | URL | Visuel carré/PNG détouré |
| `label` | string | Libellé (traduit côté front si connu : Tennis, Barbouches, Pulls, Talons, Chemises) |

### 5.4 Tuiles « Catégories femme » — `categories[]`

| Champ | Type | Règle |
| --- | --- | --- |
| `src` | URL | Visuel large (seed : 630×158) |
| `label` | string | `Talons`, `Tennis`, `Sandales`, `Ballerines`… |
| `left` | booléen | Position du texte : `true` = à gauche (alignement compact) |

Ces tuiles renvoient vers `/boutique#femme` : si les ancres de catégories changent, le CMS
doit exposer le lien `href` explicite.

### 5.5 Bannière promo — `promo`

| Champ | Type |
| --- | --- |
| `image` | URL |
| `title` | `{ fr, en }` |
| `sub` | `{ fr, en }` |
| `href` | route interne |

### 5.6 Onboarding mobile / PWA — `onboarding[]`

3 slides attendues : visuel, titre et sous-titre FR/EN. Elles ne s'affichent qu'à la
première visite sur mobile et sont stockées côté navigateur. Le CMS doit pouvoir
réordonner, activer/désactiver et modifier ces 3 écrans.

---

## 6. Réglages commerce — `checkout`

| Champ | Type | Règle | Usage |
| --- | --- | --- | --- |
| `deliveryFee` | entier ≥ 0 | FCFA | Frais de livraison sur `/panier` et `/commande` |
| `promo.code` | string | majuscules, sans espace ; vide = aucun code | Code promo unique |
| `promo.percent` | entier 0–100 | remise en % | Appliqué au sous-total |
| `promo.minSubtotal` | entier ≥ 0 | FCFA | Sous-total minimum pour accepter le code |

> Le code promo doit être **revalidé côté serveur** : le front ne fait qu'un calcul
> d'aperçu. Le CMS/API doit refuser un code expiré, désactivé ou hors seuil.

Réglages attendus en plus dans l'admin (le front les affiche déjà en dur ou via i18n) :
devise (FCFA), pays de livraison, délais, moyens de paiement actifs (carte, Orange Money,
MTN MoMo), numéros de support, réseaux sociaux.

---

## 7. Annonces, promotions et publicités

Troisième famille de contenus pilotables : **messages courts, offres commerciales et
encarts sponsorisés**, affichés en pop-up ou insérés dans les espaces du site. Ils
partagent un même objet « campagne » et se distinguent par leur `type` et leur
`placement`.

| Type | Objet | Exemples |
| --- | --- | --- |
| `annonce` | Information de service | « Livraison offerte dès 25 000 FCFA », fermeture exceptionnelle, nouveau point de retrait |
| `promo` | Offre marchande | « -20 % sur la collection femme », code `ALLZ15`, déstockage, ventes privées |
| `pub` | Encart sponsorisé / marque partenaire | Visuel de marque, opération co-brandée, bannière partenaire |

### 7.1 Inventaire des emplacements

| Clé technique | Emplacement | Format | Taille conseillée | Visible sur |
| --- | --- | --- | --- | --- |
| `announcement-bar` | Barre fine au-dessus du header | texte + lien | 1 ligne, 40–48 px | toutes les pages |
| `home-hero-overlay` | Pastille sur le carrousel d'accueil | image + CTA | 320×120 | accueil |
| `home-inline` | Bloc entre deux sections d'accueil | visuel paysage | 1200×400 | accueil |
| `shop-inline` | Carte pleine largeur dans la grille boutique | visuel paysage | 1200×300 | boutique |
| `product-inline` | Sous la description produit | visuel carré ou paysage | 600×400 | fiche produit |
| `cart-inline` | Encart dans le panier | visuel compact | 600×200 | panier |
| `checkout-inline` | Encart avant le paiement | visuel compact | 600×200 | commande (hors champs de paiement) |
| `popup` | Fenêtre modale au centre | image + titre + CTA | 800×600 (4:3) | toutes les pages, selon règles |
| `interstitial` | Plein écran mobile | visuel 9:16 | 1080×1920 | mobile uniquement |
| `mobile-sticky` | Bandeau au-dessus de la tabbar mobile | bandeau + CTA | 1080×180 | mobile |

Règles d'inventaire : au maximum **une annonce de barre**, une campagne par emplacement
`inline` simultanément, et **un seul pop-up à l'écran** à un instant donné.

### 7.2 Objet « campagne »

| Champ | Type | Obligatoire | Règle |
| --- | --- | --- | --- |
| `id` | slug | ✅ | Immuable, sert aux statistiques |
| `type` | `annonce` \| `promo` \| `pub` | ✅ | Détermine les options d'édition |
| `placement` | clé du §7.1 | ✅ | Un emplacement par campagne |
| `image` | URL | ⬜ | Obligatoire pour `pub`, `popup`, `interstitial` et `mobile-sticky` |
| `title` | `{ fr, en }` | ✅ | Message principal, court (< 60 caractères conseillés) |
| `sub` | `{ fr, en }` | ⬜ | Précision ou conditions de l'offre |
| `cta.label` | `{ fr, en }` | ⬜ | Texte du bouton (« Voir l'offre ») |
| `cta.href` | route interne | ⬜ | Obligatoire si `cta.label` existe ; route existante |
| `promoCode` | string | ⬜ | Pour `type = promo` : doit exister dans `checkout.promo` ou dans la liste des codes |
| `audience.locales` | `fr` \| `en`[] | ⬜ | Vide = les deux langues |
| `audience.devices` | `desktop` \| `mobile`[] | ⬜ | Vide = tous |
| `audience.categories` / `.collections` | string[] | ⬜ | Ciblage par catégorie ou collection |
| `startsAt` / `endsAt` | ISO 8601 | ✅ | `endsAt > startsAt` ; hors plage = invisible |
| `active` | booléen | ✅ | Coupure immédiate sans supprimer |
| `priority` | entier | ⬜ | Départage quand deux campagnes visent le même emplacement |
| `frequency` | objet | ⬜ | Voir §7.3, utile pour `popup` / `interstitial` |
| `dismissible` | booléen | ⬜ | `false` interdit pour le pop-up : la croix reste obligatoire |

### 7.3 Règles d'affichage et de fréquence (pop-up)

1. **Un seul pop-up visible** à la fois, jamais deux campagnes empilées.
2. Fréquence limitée : `maxPerSession` (défaut 1), `maxPerDay` (défaut 2), `delayMs` avant
   apparition (défaut 3 000 ms) — le pop-up ne doit pas bloquer le premier rendu.
3. **Fermeture évidente** : croix visible, touche `Échap`, clic sur le fond, focus piégé
   dans la modale (`aria-modal`), pas de fermeture cachée ni de navigation forcée.
4. Pas de pop-up sur `/commande`, `/verification`, `/maintenance` ni pendant un paiement.
5. Mémorisation de la fermeture côté navigateur : une campagne refusée ne réapparaît pas
   le même jour.
6. Aucune publicité ne doit dégrader le chargement : images en `loading="lazy"` hors
   premier écran, pas de blocage du LCP.
7. Sur mobile, le bandeau `mobile-sticky` se place **au-dessus de la tabbar** et ne doit
   jamais masquer les boutons d'achat de la fiche produit.
8. Les encarts `home-inline` / `shop-inline` doivent respecter la grille : ils occupent une
   ligne complète ou une carte, sans casser l'alignement des produits.

### 7.4 Écran d'administration des campagnes

- **Liste** : type, emplacement, période, statut (brouillon / programmée / active /
  terminée), audience, impressions, clics, taux de clic, taux de fermeture.
- **Calendrier** : vue mois/semaine de toutes les campagnes pour éviter les collisions.
- **Éditeur** : type, emplacement, visuel, textes FR/EN, CTA, code promo, ciblage,
  planification, fréquence, priorité, activation ; aperçu desktop/mobile en temps réel.
- **Actions** : dupliquer, mettre en pause, arrêter immédiatement, archiver, prévisualiser
  avant publication.
- **Statistiques** : impressions, clics, fermetures, conversions attribuées (si le suivi
  commande est branché).
- **Contrôles** : alerte si deux campagnes actives partagent le même emplacement et la même
  priorité, si un visuel n'a pas les bonnes dimensions, ou si le lien CTA est cassé.

### 7.5 API et événements

| Méthode | Route | Rôle |
| --- | --- | --- |
| `GET` | `/campaigns?placement=...&locale=...&device=...` | Campagnes actives à afficher |
| `GET` / `POST` / `PUT` / `DELETE` | `/campaigns`, `/campaigns/{id}` | CRUD admin |
| `POST` | `/campaigns/{id}/events` | Remonter `impression`, `click`, `close` pour les statistiques |

> État actuel du front : **aucun emplacement publicitaire n'est encore implémenté**. La
> bannière `promo` de l'accueil est un contenu statique (voir §5.5). Le CMS doit exposer
> l'inventaire ci-dessus et le front ajoutera les emplacements correspondants ; en
> attendant, une campagne ne doit jamais être publiée sur un emplacement non supporté.

## 8. Comptes partenaires, affiliation et portefeuille in-app

Troisième brique commerciale : des **comptes partenaires** créés par l'admin, qui diffusent
des **liens d'affiliation** et des **codes promo** et touchent un pourcentage sur les achats
qu'ils génèrent, plus un **portefeuille in-app** ouvert à tous les utilisateurs, utilisable
comme moyen de paiement avec un avantage défini par l'admin.

### 8.1 Comptes partenaires

Créés et gérés **exclusivement par l'admin** (aucune inscription publique).

| Champ | Type | Obligatoire | Règle |
| --- | --- | --- | --- |
| `id` | slug | ✅ | Identifiant du partenaire, réutilisé dans les URLs d'affiliation |
| `displayName` | string | ✅ | Nom affiché au client (« Partenaire Allz ») |
| `type` | `influenceur` \| `revendeur` \| `media` \| `salarie` | ✅ | Détermine les conditions par défaut |
| `email` / `phone` | string | ✅ | Coordonnées de contact et de connexion |
| `status` | `actif` \| `suspendu` \| `archivé` | ✅ | Suspendu = liens et codes désactivés immédiatement |
| `commissionPercent` | nombre 0–100 | ✅ | Pourcentage reversé sur chaque achat attribué |
| `commissionBase` | `subtotal` \| `subtotal_after_discount` \| `margin` | ✅ | Base de calcul de la commission |
| `payoutMethod` | `wallet` \| `mobile_money` \| `virement` | ✅ | Destination des commissions |
| `attributionWindowDays` | entier ≥ 1 | ⬜ | Durée d'attribution du lien (défaut 30) |
| `code` | string | ⬜ | Code promo personnel du partenaire (majuscules) |
| `createdAt` | ISO 8601 | ✅ | Date de création |

Règles : un partenaire ne voit **que ses propres** liens, codes, ventes et commissions. Ses
identifiants ne lui donnent aucun accès au back-office.

### 8.2 Liens d'affiliation et codes promo

- **Lien** : `https://allz.example/produit/{id}?ref={partnerId}` (ou `?ref=…&utm_…`).
  Le paramètre est mémorisé côté navigateur pendant `attributionWindowDays`.
- **Code promo** : code personnel du partenaire, cumulable ou non avec la remise
  portefeuille selon le réglage global (§8.4).
- **Attribution** : dernier clic gagnant par défaut ; attribuer à un partenaire unique par
  commande ; pas de commission sur commande annulée / remboursée ; pas d'auto-commande.
- **Anti-fraude** : détection d'auto-parrainage, de clics répétés, de codes partagés en
  masse ; commissions en attente (`pending`) avant validation (délai paramétrable).
- **Statuts de commission** : `pending` → `approved` → `paid` (+ `cancelled`).

### 8.3 Portefeuille in-app

Ouvert à **tous les utilisateurs** disposant d'un compte.

| Élément | Règle |
| --- | --- |
| Solde | Montant en FCFA, toujours calculé côté serveur ; le front ne l'estime jamais |
| Alimentation | Recharge par mobile money / carte, remboursement, cashback, commission partenaire |
| Débit | Paiement d'une commande, retrait |
| Historique | Liste datée des mouvements : type, montant, commande liée, statut |
| Devise | Unique (FCFA) ; pas de conversion multi-devises |
| Sécurité | Double validation pour les retraits, plafonds journaliers, vérification du téléphone |

### 8.4 Paiement et avantages du portefeuille

Au moment de la commande, le client choisit **mobile money / carte** ou **portefeuille in-app**.

| Règle | Détail |
| --- | --- |
| Remise portefeuille | `walletDiscountPercent` défini par l'admin (ex. 5 %), appliquée uniquement si le paiement se fait avec le portefeuille |
| Ordre de calcul | Sous-total → remise portefeuille → code promo (selon cumul autorisé) → frais de livraison |
| Cumul | Réglage `walletDiscountStackable` : remise portefeuille cumulable ou non avec un code promo |
| Plafond | `walletDiscountMax` optionnel (montant maximum de remise par commande) |
| Solde insuffisant | Le paiement portefeuille est proposé uniquement si `solde ≥ total` ; sinon le client paie la différence par mobile money |
| Retrait | Retrait du solde vers mobile money soumis à validation admin et à un minimum paramétrable |
| Revalidation | Le serveur recalcule toujours la remise (un client ne peut pas la modifier) |

### 8.5 Réglages administrables

| Réglage | Clé | Défaut proposé |
| --- | --- | --- |
| Remise paiement portefeuille | `wallet.discountPercent` | `0` |
| Remise maximale | `wallet.discountMax` | `0` (aucun plafond) |
| Cumul remise + code promo | `wallet.discountStackable` | `false` |
| Commission partenaire par défaut | `affiliation.defaultCommissionPercent` | `5` |
| Durée d'attribution | `affiliation.attributionWindowDays` | `30` |
| Délai avant validation d'une commission | `affiliation.holdDays` | `7` |
| Montant minimum de retrait | `wallet.minWithdrawal` | `5000` |
| Plafond journalier de retrait | `wallet.dailyWithdrawalLimit` | `100000` |

### 8.6 Écrans d'administration requis

- **Partenaires** : liste (nom, type, statut, taux, ventes du mois, commissions dues),
  création / modification / suspension, génération du lien et du code, accès à un tableau de
  bord partenaire (lecture seule).
- **Commissions** : liste filtrable par partenaire / statut / période, validation ou refus,
  marquage comme payé, export CSV, historique des paiements.
- **Portefeuilles** : recherche d'un utilisateur, solde, historique des mouvements,
  ajustement manuel (crédit / débit) motivé et journalisé, blocage d'un portefeuille.
- **Réglages** : les huit paramètres du §8.5, avec simulation (« pour un panier de 20 000
  FCFA, remise portefeuille = … »).
- **Audit** : toute modification de solde ou de commission doit être traçable.

### 8.7 API attendue

| Méthode | Route | Rôle |
| --- | --- | --- |
| `POST` | `/partners` · `PATCH /partners/{id}` | Création / gestion des comptes partenaires |
| `GET` | `/partners/{id}/stats` | Ventes, clics, commissions du partenaire |
| `GET` | `/wallet` | Solde + mouvements de l'utilisateur connecté |
| `POST` | `/wallet/topup` | Recharge (mobile money / carte) |
| `POST` | `/wallet/withdraw` | Demande de retrait |
| `POST` | `/checkout` | Paiement ; le serveur applique remise portefeuille, code promo et commission |
| `GET` | `/commissions` · `PATCH /commissions/{id}` | Suivi et validation des commissions |
| `GET` / `PUT` | `/settings/wallet`, `/settings/affiliation` | Réglages du §8.5 |

### 8.8 Côté frontend : état actuel et reste à faire

| Élément | État |
| --- | --- |
| Bouton **Partager** sur chaque fiche produit | ✅ Implémenté : partage natif (`navigator.share`) avec repli copie du lien |
| Page **Portefeuille** (`/portefeuille`) | ⛔ À créer quand l'API wallet existe : solde, mouvements, recharge, retrait |
| Option de paiement **Portefeuille** dans `/commande` | ⛔ À ajouter : le checkout actuel ne propose que carte, Orange Money et MTN MoMo |
| Bandeau « avantage portefeuille » sur panier / commande | ⛔ À ajouter (remise et cumul affichés depuis les réglages) |
| Espace **Partenaire** public | ⛔ À créer : connexion dédiée, lien d'affiliation, code, statistiques (lecture seule) |
| Attribution `?ref=` | ⛔ À ajouter : mémorisation du paramètre puis transmission à la commande |

> Aucun solde ni commission n'est simulé dans le front : ces montants doivent venir du
> serveur, jamais du navigateur.

## 9. Catalogue de pages et de composants à piloter

| Zone du site | Contenu piloté par le CMS |
| --- | --- |
| `/` Accueil | Hero, marques, collections rondes, catégories femme, promo, produits populaires (`popular`) |
| `/boutique` | Titre, filtres (collections, catégories, types, gammes, couleurs, pointures), `pageSize`, ordre des produits |
| `/produit/{id}` | Fiche complète, galerie, description, avis, produits liés (même collection), étiquette Certified |
| `/panier` | Frais de livraison, code promo |
| `/commande` | Frais, code promo, moyens de paiement actifs |
| `/commande/resultat` | Message de succès / échec |
| Header / tabbar mobile | Liens de navigation, recherche, favoris, panier, compte, barre d'annonce |
| Fiche produit | Bouton **Partager** (partage natif, repli copie du lien) |
| `/portefeuille` (à créer) | Solde, mouvements, recharge, retrait |
| `/partenaire` (à créer) | Lien d'affiliation, code promo, statistiques et commissions du partenaire |
| `/commande` | Choix du paiement : mobile money / carte **ou portefeuille in-app** (remise paramétrée) |
| Emplacements publicitaires | Bandeaux, encarts in-page, pop-up, bandeau mobile (voir §7) |
| Footer | Liens boutique, service client, newsletter, mentions et pages légales |
| `/maintenance` | Écran d'attente (activer/désactiver depuis le CMS) |
| `/hors-ligne` | Page PWA locale (non éditable) |
| Métadonnées SEO | Titre, description, image Open Graph, indexation par page |

---

## 10. Écrans d'administration à livrer

### 10.1 Tableau de bord
Produits publiés / brouillons, commandes du jour, chiffre d'affaires, stocks bas,
avis en attente, état du webhook de revalidation.

### 10.2 Produits
Liste filtrable (collection, catégorie, type, gamme, statut), recherche, tri, actions
groupées (publier, dépublier, supprimer, changer de gamme), pagination.
Formulaire détaillé : voir §4.1.

### 10.3 Taxonomies
Un écran par liste (Collections, Catégories, Types, Gammes, Couleurs, Pointures) :

- ajouter, renommer, réordonner, activer/désactiver, supprimer ;
- traduction FR/EN par valeur ;
- compteur d'utilisation (« 12 produits ») ;
- blocage de suppression si la valeur est utilisée, avec proposition de réaffectation ;
- pour les gammes : couleur de badge (aucune / bleu / or).

### 10.4 Contenus
Hero, marques, collections rondes, tuiles catégories, promo, onboarding : édition en
place, glisser-déposer pour l'ordre, aperçu desktop/mobile, dates de campagne.

### 10.5 Médias
Bibliothèque d'images avec recherche, aperçu, dimensions, poids, texte alt, formats
acceptés (PNG, JPG, WebP), compression automatique, images de remplacement, interdiction
des fichiers > 2 Mo. Les produits exigent un visuel carré.

### 10.6 Commandes
Liste (numéro, date, client, total, statut, paiement), détail (articles, pointures,
adresse, code promo appliqué, frais), changement de statut (en attente, payée, expédiée,
livrée, annulée, remboursée), export CSV, impression de facture.

### 10.7 Clients
Comptes (nom, e-mail, téléphone), historique de commandes, favoris, désactivation du
compte, réinitialisation d'accès. L'inscription actuelle se termine par une vérification
par code (4 chiffres dans la maquette) : le CMS doit piloter la durée de validité, le
nombre d'essais et le renvoi du code.

### 10.8 Avis
Modération (approuver / refuser), réponse, signalement, recalcul de la note moyenne et
du compteur affichés sur le produit. Les avis du front sont actuellement simulés : le CMS
doit fournir la liste réelle et l'API de soumission.

### 10.9 Réglages
Livraison, code promo, devise, moyens de paiement, maintenance, SEO par défaut, langues
(FR/EN), liens sociaux, utilisateurs admin et rôles.

### 10.10 Annonces, promotions et publicités

Gestion complète des campagnes décrites au §7 : liste, calendrier, éditeur avec aperçu,
planification, ciblage, fréquence, statistiques et arrêt d'urgence.

### 10.11 Partenaires, commissions et portefeuilles

Gestion des comptes partenaires (création, taux, liens et codes, suspension), validation
des commissions et administration des portefeuilles clients : voir §8.6.

### 10.12 Journal d'audit
Horodatage, utilisateur, entité, action, diff avant/après, adresse IP.

---

## 11. Workflow de publication et cache

1. L'admin modifie un contenu → enregistrement en brouillon.
2. Aperçu signé (URL temporaire) pour valider le rendu.
3. Publication → le CMS appelle le webhook de revalidation du front.
4. Le front invalide le tag de catalogue et sert la nouvelle version.
5. Journalisation de la publication (auteur, date, version).

Contraintes : publication programmée, retour arrière vers une version précédente,
brouillons invisibles du public, jamais de redéploiement pour un changement de contenu.

---

## 12. Contrat d'API attendu par le front

### 12.1 Lecture (consommée par le site)

| Méthode | Route | Réponse |
| --- | --- | --- |
| `GET` | `/catalog` | Objet complet conforme à `Catalog` (contenus + taxonomies + réglages + produits publiés) |
| `GET` | `/products/{id}` | Produit publié |
| `GET` | `/products?ids=...` | Produits liés |

Le front normalise déjà un payload incomplet : `sizeRange`, `priceRange`, `pageSize`,
`types`, `colors`, `productCategories`, `tiers`, `checkout` ont des valeurs de repli
sûres (`normalizeCatalog`). Un CMS ne doit néanmoins jamais s'appuyer sur ces replis.

### 12.2 Écriture (admin)

| Méthode | Route | Rôle |
| --- | --- | --- |
| `POST` / `PUT` / `DELETE` | `/products`, `/products/{id}` | CRUD produit, brouillon/publié |
| `GET` / `POST` / `PUT` / `DELETE` | `/taxonomies/{collection|category|type|tier|color|size}` | Gestion des listes de filtres |
| `PUT` | `/content/{hero|brands|collections|categories|promo|onboarding}` | Contenus de l'accueil |
| `PUT` | `/settings/checkout` | Livraison, code promo |
| `GET` / `PATCH` | `/orders`, `/orders/{id}` | Commandes |
| `GET` / `PATCH` | `/customers`, `/customers/{id}` | Clients |
| `GET` / `PATCH` | `/reviews`, `/reviews/{id}` | Avis |
| `POST` | `/media` | Upload + alt + dimensions |
| `GET` / `POST` / `PUT` / `DELETE` | `/campaigns`, `/campaigns/{id}` | Annonces, promotions, publicités et pop-up (voir §7) |
| `POST` | `/campaigns/{id}/events` | Statistiques d'impression / clic / fermeture |
| `POST` / `PATCH` | `/partners`, `/partners/{id}` | Comptes partenaires (créés par l'admin) |
| `GET` / `PATCH` | `/commissions`, `/commissions/{id}` | Suivi et validation des commissions |
| `GET` / `POST` | `/wallet`, `/wallet/topup`, `/wallet/withdraw` | Portefeuille in-app |
| `GET` / `PUT` | `/settings/wallet`, `/settings/affiliation` | Remise portefeuille et règles d'affiliation |
| `POST` | `/revalidate` | Webhook de cache (secret serveur) |

### 12.3 Exemple de payload produit

```json
{
  "id": "air-jordan-1",
  "name": "Air Jordan 1",
  "tier": "ultra",
  "priceCfa": 18500,
  "image": "/images/product-air-jordan-1.png",
  "alt": "Air Jordan 1 bleu, blanc et noir",
  "description": { "fr": "…", "en": "…" },
  "gallery": ["/images/product-air-jordan-1.png"],
  "rating": 4.5,
  "reviews": 266,
  "collection": "Chaussures",
  "categories": ["Homme", "Femme"],
  "types": ["Basket"],
  "colors": ["Bleu", "Blanc", "Noir"],
  "sizes": [39, 40, 41, 42, 43, 44, 45],
  "popular": true
}
```

---

## 13. Règles de validation transverses

1. **Entiers uniquement** pour les prix, pointures, compteurs et réglages (pas de
   `"15 000"`, pas de décimales).
2. `min < max` pour toutes les bornes ; pas (`sizeStep`) ≥ 1.
3. Les bornes de pointures doivent **englober les pointures de tous les produits publiés**.
4. `percent` entre 0 et 100 ; `deliveryFee` ≥ 0 ; `pageSize` ≥ 1.
5. Un produit ne peut être publié que si `categories`, `types`, `colors`, `sizes`, `tier`,
   `collection`, `priceCfa`, `image` et `alt` sont renseignés **et cohérents avec les
   taxonomies actives**.
6. Une valeur de taxonomie utilisée ne peut être supprimée sans réaffectation.
7. `id` de produit immuable après publication (les URLs et les favoris en dépendent).
8. Toute image doit avoir un `alt` ; formats PNG/JPG/WebP, poids maîtrisé.
9. Les textes publics doivent exister en **FR et EN**.
10. Un lien éditorial doit pointer vers une route existante (validation au moment de la
    publication).
11. Une campagne doit avoir `endsAt > startsAt`, un `placement` supporté par le front, et
    un code promo existant si `type = promo`.
12. Le pop-up reste toujours fermable : `dismissible` ne peut pas être désactivé sur
    `popup` / `interstitial`.
13. Une commission partenaire est comprise entre 0 et 100 % et n'est validée qu'après le
    délai de rétention, jamais sur une commande annulée ou remboursée.
14. Le solde du portefeuille, la remise portefeuille et les commissions sont **toujours
    calculés et signés côté serveur** : le navigateur ne peut ni les modifier ni les estimer.
15. La remise portefeuille ne s'applique qu'à un paiement par portefeuille, dans la limite
    du plafond réglé, et son cumul avec un code promo suit `wallet.discountStackable`.

---

## 14. Ce qui n'est pas encore couvert côté frontend (mocks à remplacer)

| Sujet | État actuel | Attendu du CMS / backend |
| --- | --- | --- |
| Authentification | Session locale (`allz_user`), inscription + code à 4 chiffres simulé | Vraie API comptes, OTP, mots de passe hachés, réinitialisation |
| Avis | Formulaire simulé, note et compteur figés | Stockage, modération, moyenne recalculée |
| Paiement | Aucun appel réel ; redirection vers `/commande/resultat?statut=succes` | Intégration carte / Orange Money / MTN MoMo, webhooks, remboursements |
| Commandes | Aucune persistance | Création côté serveur, statuts, stock décrémenté |
| Stock | Champ absent du contrat | Quantité par pointure, alertes de rupture |
| Newsletter & formulaires | Redirigés vers `/maintenance` | Endpoints dédiés ou intégration e-mailing |
| Annonces / pubs / pop-up | Aucun emplacement dans le front (seule la bannière `promo` statique existe) | Inventaire §7.1, moteur de diffusion, fréquence, statistiques |
| Partenaires / affiliation | Aucun compte partenaire, aucun paramètre `?ref=` traité | Comptes créés par l'admin, attribution, commissions (voir §8) |
| Portefeuille in-app | Aucun solde ni mouvement dans le front | API wallet, remise de paiement, recharge et retrait (voir §8) |
| Pages service client | Routes non livrées (`/contact`, `/faq`, `/guide`, `/livraison`, `/conditions`, `/confidentialite`) | Contenus éditables dans le CMS |
| SEO | Valeurs par défaut dans le code | Titres, descriptions et images OG par page et par produit |

---

## 15. Checklist de recette CMS

- [ ] Créer un produit avec toutes les valeurs de filtres : il apparaît en boutique avec le
      bon filtre, la bonne étiquette Certified et la bonne URL.
- [ ] Ajouter une catégorie, un type et une couleur : ils apparaissent immédiatement dans
      les filtres et dans le formulaire produit.
- [ ] Tenter de supprimer une valeur utilisée : la suppression est bloquée.
- [ ] Dépublier un produit : disparition de la boutique, de l'accueil, des produits liés.
- [ ] Modifier un texte FR/EN d'accueil : le site bascule correctement de langue.
- [ ] Changer le code promo et les frais de livraison : panier et commande à jour.
- [ ] Remplacer une image de produit : galerie et cartes mises à jour, aucun 404.
- [ ] Publier un contenu : le cache est invalidé, sans redéploiement.
- [ ] Modifier une commande, la retrouver avec son historique d'audit.
- [ ] Programmer une annonce et une pub : elles apparaissent au bon emplacement, dans
      la fenêtre de dates, et disparaîssent à l'échéance.
- [ ] Créer un pop-up : fermeture par croix / `Échap` / clic sur le fond, pas de second
      pop-up empilé, non réaffiché le même jour après fermeture.
- [ ] Vérifier le ciblage (langue, appareil, catégorie) et les statistiques
      impressions / clics.
- [ ] Créer un compte partenaire : son lien et son code fonctionnent, une commande
      attribuée génère la bonne commission, une commande annulée l'annule.
- [ ] Payer avec le portefeuille : remise appliquée selon le réglage, solde débité, cumul
      avec un code promo conforme à `wallet.discountStackable`.
- [ ] Tenter un paiement portefeuille avec un solde insuffisant : le complément par mobile
      money est proposé.
- [ ] Tester le bouton **Partager** d'une fiche produit sur mobile et sur desktop.
- [ ] Activer le mode maintenance : le site affiche `/maintenance` pour les visiteurs.
- [ ] Vérifier les rôles : un éditeur de contenu ne peut pas toucher aux prix.
