# Backend da noma — imagem de produção.
#
# Dois estágios: o primeiro instala tudo e compila; o segundo leva só o que
# roda (dependências de produção, o build e as migrações). O Prisma gera o
# cliente DENTRO da imagem, então o motor de consulta casa com o sistema da
# imagem final — gerar no Mac e copiar daria um binário que não roda no Linux.

# ---------------------------------------------------------------------------
FROM node:22-bookworm-slim AS build
WORKDIR /app

# O Prisma precisa do OpenSSL para escolher o motor certo.
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx prisma generate && npm run build

# Só as dependências de produção seguem para a imagem final. O CLI do Prisma
# é uma delas: é ele que aplica as migrações na subida.
RUN npm prune --omit=dev

# ---------------------------------------------------------------------------
FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production

RUN apt-get update && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma

# Sem root: um processo comprometido não ganha a máquina junto.
USER node

EXPOSE 3333

# As migrações rodam a cada subida, antes do servidor. Para uma instância
# só, é o caminho mais simples e seguro: `migrate deploy` só aplica o que
# falta e nunca apaga nada por conta própria. Com várias instâncias, mova
# este passo para um comando de release do host.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/src/main.js"]
