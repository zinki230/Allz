# Manuel utilisateur — Panneau d'administration Allz

Ce document décrit le panneau d'administration du site Allz (`/admin`).
Il est destiné aux membres de l'équipe ayant un compte à privilèges.

## 1. Accès

1. Ouvrir le site et aller sur `/admin` (ou `/connexion?next=%2Fadmin`).
2. Se connecter avec un compte dont le rôle est `ADMIN` ou un rôle gestionnaire.
3. Le compte doit avoir été créé par un administrateur (voir « Équipe »).
4. Après une modification de rôle en base, se déconnecter puis se reconnecter.

Le bouton « Retour à la boutique » (en haut à droite) ramène au site public.

## 2. Navigation

Le menu latéral contient les écrans suivants :

| Menu | Route | Rôle principal |
| --- | --- | --- |
| Aperçu | `/admin` | ADMIN |
| Page d'accueil | `/admin/accueil` | ADMIN |
| Produits | `/admin/produits` | PRODUCT_MANAGER |
| Stock | `/admin/stock` | INVENTORY_MANAGER |
| Filtres | `/admin/filtres` | ADMIN |
| Annonces | `/admin/annonces` | ADMIN |
| Commandes | `/admin/commandes` | ORDER_MANAGER |
| Livraisons | `/admin/livraisons` | DELIVERY_MANAGER |
| Zones | `/admin/zones` | DELIVERY_MANAGER |
| Clients | `/admin/clients` | ADMIN |
| Équipe | `/admin/equipe` | ADMIN |
| Service client | `/admin/contenu` | ADMIN |
| Notifications | `/admin/notifications` | SUPPORT |
| Affiliés | `/admin/affilies` | AFFILIATE_MANAGER |
| Rapports | `/admin/rapports` | REPORTS_MANAGER |
| Paramètres | `/admin/parametres` | ADMIN |

## 3. Aperçu

Affiche les statistiques principales : nombre de commandes, de clients, de produits,
meilleures ventes et dernières commandes. Lecture seule.

## 4. Produits (`/admin/produits`)

### 4.1 Liste et recherche

- Filtre par catégorie et recherche par nom.
- Chaque produit affiche son statut (Publié / Brouillon) et son stock disponible.

### 4.2 Créer un produit

1. Cliquer sur « Ajouter un produit ».
2. Remplir : nom, marque, description (FR), description (EN, optionnel), prix, gamme (entrée / milieu / haut / premium).
3. Choisir les catégories (plusieurs possibles). Ajouter une nouvelle catégorie si besoin.
4. Ajouter des pointures (ex. `38, 39, 40` ou `36-41`).
5. Ajouter des couleurs (nom + code hex). Chaque couleur × pointure crée une variante.
6. Ajouter des images (glisser-déposer ou sélection). Conserver les images actuelles lors d'une modification.
7. Ajouter une vidéo (optionnel) : fichier vidéo converti automatiquement en MP4.
8. Cliquer sur « Enregistrer ».

En cas d'erreur, le message renvoyé par l'API s'affiche (slug ou SKU déjà existant, etc.).

### 4.3 Modifier un produit

1. Cliquer sur « Modifier » dans la ligne du produit ou dans le modal de détail.
2. Changer les champs souhaités.
3. Cliquer sur « Enregistrer ».

### 4.4 Publier / marquer indisponible

- « Publier » : passe le produit de Brouillon à Publié (visible sur le site).
- « Marquer indisponible » : repasse en Brouillon (masqué du site, sans suppression).
- La suppression définitive n'est possible que si aucune commande ne référence le produit ; sinon il est archivé.

### 4.5 Stock

Le stock disponible se calcule : `en stock − réservé`. Pour réapprovisionner, voir « Stock ».

## 5. Stock (`/admin/stock`)

### 5.1 Créer un entrepôt

1. Remplir Code, Nom, Ville.
2. Cliquer sur « Créer ».
3. L'ID de l'entrepôt s'affiche dans la liste (à conserver pour la réception).

### 5.2 Réceptionner du stock

1. Choisir la variante (SKU).
2. Choisir l'entrepôt.
3. Saisir la quantité et un motif.
4. Cliquer sur « Enregistrer ».

Le stock disponible est mis à jour et un mouvement de stock est enregistré.

### 5.3 Consulter le stock actuel

Le tableau affiche, par variante et entrepôt : en stock, réservé, disponible.

## 6. Filtres (`/admin/filtres`)

Gère les collections, catégories, marques, types, gammes, couleurs et pointures
affichés sur la boutique. Les collections sont liées aux articles par leurs catégories.

## 7. Annonces (`/admin/annonces`)

Créer, publier, masquer ou supprimer des annonces et promotions affichées en haut du site.
Champs : titre, message, lien, ton (promo / info), actif.

## 8. Commandes (`/admin/commandes`)

### 8.1 Liste

- Affiche toutes les commandes (numéro, client, articles, date, total, statut).
- Filtrer par statut.

### 8.2 Confirmer une commande

Pour une commande en attente de confirmation (`AWAITING_REVIEW`) :
1. Cliquer sur « Confirmer ».
2. Le statut passe à `CONFIRMED`.

### 8.3 Marquer une commande livrée

Pour une commande ouverte :
1. Saisir le montant réel de vente.
2. Cliquer sur « Marquer livré ».
3. Le statut passe à `DELIVERED`.

### 8.4 Annulation par le client

Un client peut annuler sa commande tant qu'elle est en attente (`AWAITING_REVIEW`
ou `AWAITING_PAYMENT`). Le stock réservé est libéré et une notification e-mail
est envoyée.

## 9. Livraisons (`/admin/livraisons`)

### 9.1 Créer une livraison

1. Choisir la commande.
2. Saisir l'ID de la zone de livraison.
3. Saisir l'ID du coursier (optionnel).
4. Cliquer sur « Créer ».

### 9.2 Mettre à jour le statut

Statuts possibles : `TO_PREPARE` → `READY` → `ASSIGNED` → `IN_TRANSIT` → `DELIVERED`
(ou `FAILED`, `CANCELED`, `RETURNED`).

1. Saisir l'ID de la livraison.
2. Choisir le nouveau statut.
3. Ajouter une note (optionnel).
4. Cliquer sur « Mettre à jour ».

## 10. Zones (`/admin/zones`)

Créer une zone de livraison : code, nom, ville, frais (FCFA).
Conserver l'ID affiché pour créer des livraisons.

## 11. Clients (`/admin/clients`)

- Liste des clients avec recherche.
- Suspension / rétablissement d'un compte.

## 12. Équipe (`/admin/equipe`)

Créer des comptes à privilèges (admin, gestionnaire de produits, de commandes,
de livraison, support, affilié). Supprimer un compte (jamais le dernier admin).
Un e-mail d'invitation est envoyé au nouveau membre.

## 13. Service client (`/admin/contenu`)

Modifier les coordonnées, réseaux sociaux, FAQ, guide, livraison, CGU et
confidentialité (versions FR et EN).

## 14. Notifications (`/admin/notifications`)

Consulter les notifications envoyées (e-mail, SMS, etc.) et en créer manuellement.

## 15. Affiliés (`/admin/affilies`)

### 15.1 Créer un affilié

1. Choisir l'utilisateur.
2. Saisir un code.
3. Saisir le taux de commission en points de base (ex. 500 = 5 %).
4. Cliquer sur « Créer ».

### 15.2 Commissions

Tableau des commissions (affilié, commande, statut commande, statut commission, date).
Mettre à jour le statut d'une commission : `APPROVED`, `PAID`, `CANCELED`.

## 16. Rapports (`/admin/rapports`)

Générer un rapport des commandes sur une période :
1. Choisir la date de début et de fin.
2. Cliquer sur « Générer ».
3. Le tableau affiche, par statut : nombre de commandes et total.

## 17. Paramètres (`/admin/parametres`)

Réglages boutique : nom de la boutique, frais de livraison, code promo, pourcentage
promo, numéro WhatsApp, option récapitulatif annuel.

## 18. Page d'accueil (`/admin/accueil`)

Modifier les slides du hero, les marques, les collections, les catégories,
la bannière promo et les textes (FR/EN).

## 19. Bonnes pratiques

- Vérifier le stock avant de confirmer une commande.
- Libérer le stock réservé lors d'une annulation.
- Ne pas supprimer un produit référencé par une commande : le marquer indisponible.
- Conserver les IDs (entrepôt, zone, livraison, commission) affichés dans les listes.
- Se déconnecter après utilisation sur un appareil partagé.