FROM node:22-alpine AS build
WORKDIR /repo
RUN apk add --no-cache ffmpeg && corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @allz/backend prisma:generate && pnpm --filter @allz/backend build
ENV NODE_ENV=production
EXPOSE 4000
CMD ["sh", "-c", "pnpm --filter @allz/backend prisma:deploy && pnpm --filter @allz/backend start:prod"]
