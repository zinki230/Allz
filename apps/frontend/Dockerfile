FROM node:22-alpine
WORKDIR /repo
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
EXPOSE 3000
CMD ["pnpm","--filter","@allz/frontend","dev"]
