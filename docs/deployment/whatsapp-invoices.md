# Factures PDF WhatsApp

Après validation de la livraison, l'API produit une facture PDF Allz avec le logo, les coordonnées du client, les lignes de commande et le montant final saisi par l'administrateur. Le PDF reste téléchargeable dans le panneau admin, même si WhatsApp n'est pas configuré.

## Configuration Cloud API

Pour l'envoi automatique, renseigner sur le serveur, sans commiter les valeurs :

- `WHATSAPP_ACCESS_TOKEN` : jeton d'accès Meta WhatsApp Cloud API.
- `WHATSAPP_PHONE_NUMBER_ID` : identifiant du numéro d'envoi dans Meta.
- `WHATSAPP_GRAPH_API_VERSION` : version Graph API utilisée par le compte.
- `WHATSAPP_INVOICE_TEMPLATE` : nom facultatif d'un modèle approuvé avec un en-tête document. À configurer pour les envois hors de la fenêtre de conversation autorisée.
- `WHATSAPP_INVOICE_TEMPLATE_LANGUAGE` : langue du modèle, par défaut `fr`.

Sans les deux premiers paramètres, le backend indique `NOT_CONFIGURED` et l'admin peut télécharger puis transmettre le PDF. Un envoi refusé par Meta renvoie `FAILED`; le fichier reste disponible.

La valeur par défaut actuelle est `v27.0`; elle reste configurable par variable d'environnement.

Après configuration des variables d'environnement dans `/opt/allz/.env.production`, recréer le backend avec Docker Compose. Ne jamais mettre le jeton dans Git, le frontend ou une variable `NEXT_PUBLIC_*`.

## Gammes de produits

La gamme est enregistrée par Prisma (`ENTRY`, `MID`, `HIGH`, `PREMIUM`) et fournie par l'API. Le site affiche Entrée de gamme et Milieu de gamme sans coche, Haut de gamme avec coche bleue, et Premium avec coche or. Le défaut `MID` classe les produits déjà enregistrés.
