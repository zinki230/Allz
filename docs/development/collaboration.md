# Collaboration

main est stable; develop intègre les changements. Créer depuis develop : feature/backend-_, feature/frontend-_, feature/mobile-* ou fix/*. Garder chaque changement dans le périmètre de son responsable.

Backend : apps/backend, migrations Prisma et source OpenAPI. Frontend : apps/frontend et coordination du client api-client. Mobile : apps/mobile. Toute modification des packages partagés, du contrat, des types, des configurations ou des outils racine nécessite une coordination préalable.

Utiliser Conventional Commits. Les PR ciblées vers develop décrivent le comportement et les contrôles réalisés. Demander une revue aux responsables concernés et valider avec les équipes clientes les changements de contrat et de migration. Ne jamais commiter secrets ou fichiers locaux.
