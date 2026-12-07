# Contribution

Backend owns apps/backend and OpenAPI source. Frontend owns apps/frontend; coordinate changes in packages/api-client. Mobile owns apps/mobile. Coordinate shared package changes.

main is stable; integrate via develop. Branch from develop using feature/backend-_, feature/frontend-_, feature/mobile-* or fix/*. Keep pull requests focused and rebase before review.

Use Conventional Commits: feat(scope):, fix(scope):, docs:, chore:, refactor:, test:. Describe verification and related contracts or migrations in the PR. Never commit secrets.
