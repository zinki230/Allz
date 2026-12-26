FROM node:22-alpine AS build
WORKDIR /repo
RUN corepack enable
ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=${NEXT_PUBLIC_GOOGLE_CLIENT_ID}
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @allz/frontend build
ENV NODE_ENV=production
EXPOSE 3000
CMD ["pnpm", "--filter", "@allz/frontend", "start"]
