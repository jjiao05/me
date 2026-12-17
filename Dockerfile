FROM oven/bun:1.3-alpine AS base

# Stage 1: Install dependencies
FROM base AS deps
WORKDIR /app
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile

# Stage 2: Build the application
FROM base AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 SKIP_ENV_VALIDATION_AT_BUILD=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN bun run build

# Stage 3: Migrations, and bun run user:create on the server (README.md)
FROM base AS migrator
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json tsconfig.json drizzle.config.ts ./
COPY drizzle ./drizzle
COPY lib ./lib
COPY messages ./messages
COPY scripts/create-user.ts ./scripts/create-user.ts
ENTRYPOINT ["bunx", "drizzle-kit", "migrate"]

# Stage 4: Production server
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
# The notes are read at request time (lib/notes/load.ts), which the standalone build doesn't trace
COPY --from=builder --chown=node:node /app/content ./content
USER node

EXPOSE 3000

# Embed commit metadata, to be used in /api/health to show build info
ARG GITHUB_SHA=unknown
ENV GITHUB_SHA=${GITHUB_SHA}

# Bun kept segfaulting in prod, so using node as runner
# But stil worth to keep bun as it's way faster for installing deps
CMD ["node", "server.js"]
