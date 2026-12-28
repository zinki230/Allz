# Allz — écrans frontend à concevoir

Brief destiné au designer UI/UX. L’audit porte sur les routes et composants présents dans `apps/frontend/src`.

## Écrans déjà dessinés dans le frontend

Ces écrans existent déjà comme prototype visuel. Le designer peut s’en servir comme référence et proposer des améliorations, mais ils ne sont pas les priorités de cette demande :

- Accueil : `/`
- Boutique, recherche, filtres et pagination : `/boutique`
- Fiche produit : `/produit/[id]`
- Panier : `/panier`
- Paiement / formulaire de commande : `/commande`
- Résultat de commande : `/commande/resultat`
- Connexion et inscription : `/connexion`, `/inscription`
- Saisie du code de vérification : `/verification`
- Onboarding : `/bienvenue`
- Hors ligne et maintenance : `/hors-ligne`, `/maintenance`

Le catalogue, les comptes, le panier et le paiement ne sont pas entièrement reliés à leurs services réels. Un écran déjà présent peut donc nécessiter des états visuels supplémentaires.

## Priorité 1 — parcours client à concevoir

| Écran / route proposée                                      | Écrans et états à livrer                                                                                                                                                                |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Favoris — `/favoris`                                        | Liste, état vide, suppression d’un favori, produit indisponible, accès invité qui renvoie vers la connexion. Le cœur existe sur les cartes produit, mais la page de liste n’existe pas. |
| Espace client — `/compte`                                   | Tableau de bord client, résumé du compte, accès aux commandes, adresses et profil, état sans commande, session expirée / reconnexion.                                                   |
| Profil — `/compte/profil`                                   | Consultation et modification du nom, e-mail et téléphone, confirmation de changement d’e-mail, erreurs de validation, sauvegarde réussie.                                               |
| Adresses — `/compte/adresses`                               | Liste, adresse par défaut, ajout, modification, suppression avec confirmation, validation de zone de livraison.                                                                         |
| Commandes — `/compte/commandes` et `/compte/commandes/[id]` | Historique, filtres par statut, détail d’une commande, articles, total, paiement, adresse, étapes de préparation et de livraison, commande annulée/échouée.                             |
| Suivi de livraison — intégré au détail de commande          | Progression (confirmée, préparation, remise au livreur, en cours, livrée), informations du livreur si disponibles, retard ou échec de livraison.                                        |
| Mot de passe oublié — `/mot-de-passe-oublie`                | Saisie e-mail, confirmation d’envoi, e-mail inconnu traité sans révélation, erreurs et possibilité de renvoyer. Le lien existe dans la connexion, mais la page manque.                  |
| Réinitialisation — `/reinitialiser-mot-de-passe`            | Nouveau mot de passe, confirmation, lien expiré/invalide et confirmation de changement réussi.                                                                                          |

### Tunnel de commande : états à compléter

La page `/commande` existe, mais elle ne présente pas encore un vrai choix d’adresse et de livraison et simule aujourd’hui un succès. Concevoir le parcours avec :

- Coordonnées et adresse de livraison, sélection ou ajout d’une adresse.
- Choix de zone / mode de livraison, frais et délai estimé.
- Récapitulatif des produits, quantités, code promotionnel et total.
- Paiement Mobile Money avec choix MTN MoMo ou Orange Money ; demande de confirmation et attente du retour fournisseur.
- États paiement en attente, réussi, refusé, expiré et réessai.
- Confirmation complète : numéro de commande, montant, moyen de paiement, livraison et prochaine action.
- Panier vide, rupture de stock au paiement, adresse hors zone et erreur réseau.

Le résultat actuel `/commande/resultat` est une carte succès/échec générique. Prévoir les variantes et le contenu détaillé ci-dessus.

## Priorité 2 — aide, contenus et pages légales

Ces liens sont déjà visibles dans le footer, mais aboutissent actuellement à l’écran générique de maintenance :

- Contact / service client — `/contact` : formulaire, canaux de contact et confirmation d’envoi.
- FAQ — `/faq` : catégories, accordéons, recherche et état sans résultat.
- Livraison et retours — `/livraison` : zones, frais, délais, procédure de retour / remboursement.
- Guide des tailles — `/guide` : tableau de tailles, conseils de mesure et note adaptée aux chaussures.
- Conditions générales — `/conditions`.
- Politique de confidentialité — `/confidentialite`.
- Confirmation newsletter : succès, adresse déjà inscrite, erreur et désinscription si prévue. Le formulaire actuel redirige vers maintenance.

Concevoir ces pages comme des pages éditoriales simples, cohérentes avec la boutique, faciles à lire sur mobile et adaptées aux textes FR/EN.

## Priorité 2 — administration (web desktop)

Aucune route d’administration frontend dédiée n’existe. Prévoir une application d’administration distincte de la boutique, avec navigation latérale, en-tête, recherche, filtres, tableaux, pagination, confirmations et permissions visibles.

- Tableau de bord : ventes, commandes à traiter, alertes de stock, livraisons en cours et période sélectionnée.
- Produits : liste, création / modification, variantes, prix, statut, images et aperçu de fiche.
- Catégories : liste, création / modification, hiérarchie et visibilité.
- Commandes : liste, détail, transitions de statut, confirmation ou annulation.
- Stock et entrepôts : niveaux par variante et entrepôt, ajustement, réception, historique des mouvements et alertes.
- Livraisons : zones, frais, affectation d’un livreur, tournée et incidents.
- Clients et utilisateurs : liste, fiche, statut, rôles et permissions.
- Affiliés et commissions : demandes, profils, attribution, commissions, approbation et paiement.
- Notifications : liste / historique, état d’envoi et rédaction d’une notification.
- Rapports : ventes, commandes, stock, affiliés, filtres de dates et export si prévu.
- Paramètres et journal d’audit : paramètres métier, historique des actions sensibles.

Prévoir au minimum les états : sans données, chargement, erreur, accès refusé, action confirmée et échec de sauvegarde. Les rôles employés peuvent masquer ou désactiver les actions non autorisées.

## Priorité 3 — pages de navigation et erreurs

- Page 404 réelle : la route catch-all affiche actuellement « maintenance » pour toute route inconnue. Séparer une vraie page introuvable de la page de maintenance planifiée.
- Pages de catégories / collections : les liens Femme, Homme et Enfants renvoient vers des ancres de `/boutique`, mais aucune page de listing dédiée n’est définie. Décider avec le produit si l’on veut des landings SEO propres à chaque audience.
- Accès refusé : état distinct pour un compte connecté sans permission, principalement dans l’administration.
- Erreur générale / service indisponible : reprise, retour boutique et identifiant de support si nécessaire.

## États transversaux à inclure dans les maquettes

Pour les écrans concernés, prévoir : chargement/squelette, état vide, recherche sans résultat, erreur de formulaire, confirmation, action destructive, erreur serveur / réseau, session expirée et petit écran mobile. Les interfaces doivent fonctionner en français et en anglais, avec des textes plus longs possibles en anglais.

## Livrables attendus du designer

1. Parcours Figma pour les priorités 1, puis l’administration.
2. Versions desktop et mobile des écrans client ; administration optimisée desktop et utilisable sur tablette.
3. États vides, chargement, erreur, succès et confirmation pour chaque parcours.
4. Composants réutilisables : navigation client, navigation admin, champs, boutons, badges de statut, tableaux, pagination, modales et notifications.
5. Spécification des variantes et comportements interactifs, y compris les étapes de commande et les statuts de livraison/paiement.
