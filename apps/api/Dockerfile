FROM node:22-alpine AS build

RUN corepack enable
WORKDIR /app

COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @naya/api... build

FROM node:22-alpine AS runtime

RUN corepack enable
WORKDIR /app

COPY --from=build /app .
EXPOSE 3002

CMD ["sh", "-c", "pnpm --filter @naya/api prisma:migrate && pnpm --filter @naya/api start"]
