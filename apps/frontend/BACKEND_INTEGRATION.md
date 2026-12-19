# Integration backend - Allz frontend

Ce document resume ce que le frontend attend du backend pour que les fonctionnalites mises en place fonctionnent.

## Roles et comptes

Roles staff :

- `admin` : acces complet au backoffice `/admin`.
- `livreur` : acces a `/livreur`, peut accepter une commande et changer son statut.
- `comptable` : acces a `/comptable`, lecture des finances uniquement.
- `affilie` (dropshippeur) : acces a `/dropshipper`, partage des liens produits.
- `client` : compte acheteur.

Compte admin de demonstration (mockup local) : `admin@allz.cm` / `allz2026`.

Ce compte est simule cote frontend et devra etre remplace par l authentification backend.

Quand l'admin cree un compte staff, le frontend cree un mot de passe initial `allz2026` et force le changement a la premiere connexion (`mustChangePassword = true`). Le backend doit :

- creer le compte avec un mot de passe temporaire ;
- marquer `mustChangePassword = true` ;
- exiger le changement avant acces aux pages protegees ;
- refuser les anciens mots de passe.

## Authentification

Routes protegees par cookie `allz_session` :

- `/panier`, `/commande`, `/favoris`, `/compte`, `/admin`, `/livreur`, `/dropshipper`, `/comptable`.

Le proxy frontend verifie seulement la presence du cookie pour les clients et la valeur `admin@allz.cm` pour `/admin`. Le backend doit verifier le role reel cote serveur.

## Produits

Modele produit utilise :

- `id`, `name`, `description`, `category` (`Homme`, `Femme`, `Enfant`)
- `collection` (ex. `Chaussures`, `Pulls`, `Chemises`)
- `types` (ex. `Basket`, `Mocassins`)
- `priceCfa`, `quantity`, `sizes`, `image`, `tier`, `rating`, `reviews`

Le formulaire admin permet de choisir la collection et les types. Le backend doit stocker ces champs et les renvoyer au catalogue.

## Commandes

Modele commande :

- `id`
- `product` (resume des articles)
- `customer` (nom)
- `phone` (telephone obligatoire, utilise par le livreur)
- `city` (ville camerounaise)
- `neighborhood` (quartier)
- `date`
- `priceCfa`
- `payment` (`Orange Money`, `Mobile Money`, `Carte`)
- `status` : `attente`, `expedie`, `livre`, `echec`
- `courier` (e-mail du livreur qui a accepte)

Flux :

1. Le client passe commande avec nom, e-mail, telephone obligatoire.
2. Le backend cree la commande en statut `attente`.
3. Le livreur accepte la commande : `courier` est renseigne et statut passe a `expedie`.
4. Le livreur marque `livre` ou `echec`.
5. L'admin voit le livreur associe et le statut.
6. Les livreurs ne voient que les commandes de leur ville (si renseignee).

## Recu PDF

Le frontend genere un PDF simple cote navigateur apres achat. Le backend devrait fournir un endpoint de recu (PDF ou JSON) pour garantir les montants, taxes et numeros officiels. Donnees minimales :

- numero de commande, date, client, e-mail, telephone
- liste des articles, pointures, quantites, prix
- sous-total, frais, reduction, total
- mode de paiement

## Filtres boutique

Les filtres sont stockes sous la cle locale `allz_filter_settings_v1`. Champs :

- `filterCollections`
- `productCategories`
- `types`
- `tiers`
- `colors`
- `sizeMin`, `sizeMax`, `sizeStep`

Le backend doit fournir ces listes et permettre leur edition par l'admin.

## Contenus editables

- Service client et reseaux sociaux : cle locale `allz_customer_service_v1`.
- Annonces/promos : cle locale `allz_announcements_v1`.
- Contenu de l'accueil : cle locale `allz_home_content_v1`.
- Parametres boutique : dans `allz_admin_state_v1`.

Le backend doit persister ces contenus et les servir au frontend.

## Securite

- Les verifications de role doivent se faire cote serveur.
- Le frontend ne fait qu'afficher selon le role local.
- Les mots de passe temporaires doivent etre changes a la premiere connexion.
- Les actions admin, livreur, comptable et dropshippeur doivent etre protegees par role.

## Endpoints suggeres

- `POST /auth/login`
- `POST /auth/change-password`
- `GET /products`
- `POST /admin/products`
- `GET /orders`
- `POST /orders`
- `PATCH /orders/:id/status`
- `PATCH /orders/:id/assign-courier`
- `GET /receipts/:id`
- `GET/PUT /admin/filters`
- `GET/PUT /admin/home-content`
- `GET/PUT /admin/announcements`
- `GET/PUT /admin/customer-service`
- `GET /admin/finance/summary`
