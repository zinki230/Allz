FROM node:22-alpine
WORKDIR /repo
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @allz/backend prisma:generate && pnpm --filter @allz/backend build
EXPOSE 4000
CMD ["sh","-c","pnpm --filter @allz/backend prisma:deploy && pnpm --filter @allz/backend start:prod"]
