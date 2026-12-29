# Images des produits

Les fichiers envoyés depuis l’administration sont décodés et convertis en WebP par
le backend. Les images JPEG, PNG, WebP et AVIF fixes sont acceptées, dans la limite
de 5 Mo par fichier et de 8 fichiers par envoi. La sortie conserve les proportions,
avec une dimension maximale de 2 000 pixels et une qualité WebP de 82.

La commande `images:migrate` examine les références de la table `product_images`.
Elle prépare les images du volume d’envoi et utilise les versions WebP présentes
dans les fichiers publics de la boutique. Les liens externes et les chemins
inconnus sont signalés pour traitement manuel. Les originaux sont conservés.

Depuis le workspace backend, lancer d’abord `pnpm images:migrate` avec
`DATABASE_URL` et `UPLOAD_DIR` configurés. Cette commande effectue une simulation.
Après sauvegarde de la table et déploiement des fichiers publics WebP, lancer
`pnpm images:migrate --apply`. Conserver la sortie dans un journal privé pour
retrouver les anciennes URL en cas de restauration. Les mises à jour vérifient
que l’URL n’a pas changé depuis sa lecture.
