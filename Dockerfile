FROM node:22-slim

RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY shared/package.json shared/
COPY bot/package.json bot/

RUN pnpm install --frozen-lockfile || pnpm install

COPY shared/ shared/
COPY bot/ bot/

WORKDIR /app/bot
CMD ["pnpm", "start"]
