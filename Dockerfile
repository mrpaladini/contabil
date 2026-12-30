# syntax=docker/dockerfile:1
# Imagem unica: interface web + API + banco SQLite + geracao de PDF (Chromium) + OCR.
# Crie a partir desta pasta:  docker build --platform linux/amd64 -t SEU_USUARIO/analise-balanco:1.3.0 .
FROM node:22-trixie-slim AS deps
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY prisma/schema.prisma prisma/schema.prisma
COPY prisma/migrations prisma/migrations
RUN npx prisma generate

# So as dependencias de execucao. Nao depende de src, para o cache valer entre versoes.
FROM deps AS prod
RUN npm prune --omit=dev --no-audit --no-fund && npx prisma generate

FROM deps AS build
COPY next.config.ts tsconfig.json postcss.config.mjs ./
COPY src src
# O build nao abre o banco; a variavel so precisa existir.
RUN DATABASE_URL=file:/tmp/build.db npm run build && rm -rf .next/cache

FROM node:22-trixie-slim
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    CHECKPOINT_DISABLE=1 \
    PLAYWRIGHT_BROWSERS_PATH=/opt/browsers \
    CHROMIUM_NO_SANDBOX=true \
    HOME=/tmp \
    PORT=3100 \
    INTERNAL_BASE_URL=http://127.0.0.1:3100 \
    DATABASE_URL=file:/data/analise.db \
    UPLOAD_DIR=/data/uploads
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends \
        openssl ca-certificates tini poppler-utils tesseract-ocr tesseract-ocr-por \
    && rm -rf /var/lib/apt/lists/*
COPY --from=prod /app/node_modules ./node_modules
RUN node node_modules/playwright/cli.js install --with-deps --only-shell chromium \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir /data && chown 1000:1000 /data
COPY --from=prod /app/prisma ./prisma
COPY --from=build /app/package.json /app/next.config.ts ./
COPY --from=build /app/.next ./.next

# O PCAI roda os pods sem root
USER 1000
EXPOSE 3100
ENTRYPOINT ["tini", "--"]
# Cria ou atualiza as tabelas antes de iniciar.
CMD ["sh", "-c", "node node_modules/prisma/build/index.js migrate deploy && exec node node_modules/next/dist/bin/next start -H 0.0.0.0 -p 3100"]
