# Allz e-commerce repository guidance

- Keep the backend a modular monolith. Add behavior inside domain modules; do not create cross-domain shortcuts or microservices prematurely.
- Backend owns the OpenAPI source. Update decorated DTOs/controllers, then regenerate docs and TypeScript contracts. Never hand-edit generated files.
- Keep web, API and Flutter dependencies inside their respective workspaces/toolchains. Coordinate root and shared package changes.
- Keep TypeScript strict, validate request DTOs, and avoid committing secrets or local environment files.
- Use Prisma Decimal for monetary values and restrictive relations for order, payment, stock and audit history.
- Run the relevant lint, typecheck, build and tests before opening a pull request.
- Domain module folders are scaffolds. Do not claim endpoints or business behavior until implemented and verified.
