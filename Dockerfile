# Builds and runs the whole app. Used by `docker compose --profile app up`.
FROM node:24-slim AS base
WORKDIR /app
# Prisma needs OpenSSL, which the slim image leaves out.
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

FROM base AS deps
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
# `postinstall` runs `prisma generate`, which only needs the schema.
RUN npm ci

FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Only read at build time, and only so the build can run. The real values are
# given when the container starts.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build" \
    AUTH_SECRET="build-only" \
    AUTH_URL="http://localhost:3000" \
    NEXT_TELEMETRY_DISABLED=1
# Public values are baked into the page scripts, so they are build arguments.
ARG NEXT_PUBLIC_POSTHOG_KEY=""
ARG NEXT_PUBLIC_POSTHOG_HOST=""
ENV NEXT_PUBLIC_POSTHOG_KEY=$NEXT_PUBLIC_POSTHOG_KEY \
    NEXT_PUBLIC_POSTHOG_HOST=$NEXT_PUBLIC_POSTHOG_HOST
RUN npx prisma generate && npm run build

FROM base AS run
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    UPLOAD_DIR=/data/uploads
COPY --from=build /app ./
# Runs as root on purpose: Railway mounts its volumes as root, and a non-root
# user could not write uploaded images to one. Railway does not accept VOLUME,
# so the uploads folder is a volume added in its dashboard (UPLOAD_DIR=/data/uploads).
RUN mkdir -p /data/uploads
EXPOSE 3000
# Apply any new migrations, then start. The Prisma command is in node_modules.
CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
