# noma — Backend

API REST do **noma**, a rede social gastronômica. Construída com **NestJS + Prisma + PostgreSQL**, autenticação via **Firebase Auth** e documentação **Swagger**.

## Stack

- NestJS 10 + TypeScript
- PostgreSQL + Prisma ORM
- Firebase Admin SDK (validação do ID token do cliente)
- class-validator / class-transformer (validação por DTO)
- Swagger / OpenAPI
- ConfigModule com validação de variáveis de ambiente
- CORS habilitado para o frontend

## Pré-requisitos

- Node.js 20+
- PostgreSQL rodando localmente (ou uma `DATABASE_URL` acessível)

## Configuração

```bash
cd backend
cp .env.example .env       # ajuste DATABASE_URL e as credenciais do Firebase
npm install
npm run prisma:generate    # gera o Prisma Client
npm run prisma:migrate     # cria as tabelas (migration inicial)
npm run db:seed            # popula usuários, lugares, reviews, listas, etc.
npm run db:import:osm      # (opcional) importa bares/restaurantes reais de SP
npm run db:seed:categories # (opcional) categorias da aba Explorar (idempotente)
npm run db:seed:achievements # (opcional) catálogo de conquistas (idempotente)
npm run db:enrich:fsq      # (opcional) busca as fotos desses lugares no Foursquare
npm run start:dev          # API em http://localhost:3333/api
```

> Caso `npm install` não execute os scripts nativos (ambientes com `allowScripts`),
> rode manualmente `npm rebuild bcrypt` e `npx prisma generate`.

- **API:** `http://localhost:3333/api`
- **Swagger:** `http://localhost:3333/docs`

### Login de teste (após o seed)

A identidade fica no **Firebase Auth**, então o seed sozinho não cria login.
Crie no console do Firebase (Authentication > Users) um usuário com o mesmo
email do seed — por exemplo `felipe@noma.app` — e entre com ele no app: no
primeiro acesso o backend liga o UID do Firebase à linha já existente no banco,
com todas as reviews, listas e favoritos do seed.

## Variáveis de ambiente

| Variável         | Descrição                                   |
| ---------------- | ------------------------------------------- |
| `DATABASE_URL`   | String de conexão do PostgreSQL             |
| `FIREBASE_PROJECT_ID`   | `project_id` do service account       |
| `FIREBASE_CLIENT_EMAIL` | `client_email` do service account     |
| `FIREBASE_PRIVATE_KEY`  | `private_key` do service account (uma linha, com `\n`) |
| `FOURSQUARE_SERVICE_KEY` | chave do Foursquare (só os scripts de importação usam) |
| `FRONTEND_URL`   | Origem(ns) liberada(s) no CORS (vírgula)    |
| `PORT`           | Porta da API (padrão `3333`)                |

## Arquitetura

```
src/
  common/        # DTOs, decorators, guards, filtros, serializers compartilhados
  config/        # validação das variáveis de ambiente
  prisma/        # PrismaModule + PrismaService (global)
  auth/          # /auth/me, /auth/sync e os guards do Firebase
  firebase/      # Admin SDK + provisionamento do usuário local
  users/         # perfil, seguir/seguidores, atualização
  places/        # listagem, busca, próximos, detalhe, reviews do lugar
  reviews/       # CRUD de reviews + likes (recalcula médias do lugar)
  lists/         # listas do usuário, coleções recomendadas, reordenação
  favorites/     # favoritar / desfavoritar
  saved-places/  # salvar (want_to_go / favorites / visited)
  rankings/      # rankings por cidade/bairro, restaurantes/bares/amigos
  stats/         # estatísticas do usuário
  achievements/  # conquistas + progresso automático
  categories/    # categorias/cozinhas e seus lugares
  map/           # pins para o mapa
```

Princípios: separação controller / service / DTO, tipagem forte, validação em
todos os inputs, paginação nas listagens, erros padronizados (`AllExceptionsFilter`)
e respostas já no formato consumido pelo frontend (`common/serializers.ts`).

## Autenticação

O cliente autentica no Firebase e envia o **ID token** em todas as chamadas:
`Authorization: Bearer <idToken>`. O backend valida o token, cria a conta local
no primeiro acesso e resolve o usuário.

- `GET /api/auth/me` → usuário autenticado (provisiona no primeiro acesso)
- `POST /api/auth/sync` → `{ username?, displayName?, avatarUrl? }` → completa o
  perfil logo após o cadastro no Firebase

Rotas privadas são protegidas por um `JwtAuthGuard` global; rotas públicas usam
`@Public()`. Rotas públicas que personalizam a resposta para quem está logado
(ex.: `likedByMe`, reviews de amigos) usam o `OptionalJwtAuthGuard`.

## Principais endpoints

Prefixo global: `/api`.

| Recurso     | Endpoints |
| ----------- | --------- |
| Auth        | `GET /auth/me`, `POST /auth/sync` |
| Users       | `GET /users/me`, `PATCH /users/me`, `PATCH /users/me/avatar`, `PATCH /users/me/username`, `GET /users/:username`, `POST/DELETE /users/:userId/follow`, `GET /users/:userId/followers`, `GET /users/:userId/following` |
| Places      | `GET /places`, `GET /places/search`, `GET /places/nearby`, `GET /places/:id`, `GET /places/:id/reviews`, `GET /places/:id/friends-reviews`, `GET /places/:id/friends-visited` |
| Reviews     | `POST /reviews`, `GET /reviews/:id`, `PATCH /reviews/:id`, `DELETE /reviews/:id`, `POST/DELETE /reviews/:id/like` |
| Lists       | `POST /lists`, `GET /lists/me`, `GET /lists/recommended`, `GET /lists/:id`, `PATCH /lists/:id`, `DELETE /lists/:id`, `POST /lists/:id/places`, `PATCH /lists/:id/places/reorder`, `DELETE /lists/:id/places/:placeId` |
| Favorites   | `GET /favorites`, `POST/DELETE /favorites/:placeId` |
| Saved       | `GET /saved-places`, `POST/DELETE /saved-places/:placeId` |
| Rankings    | `GET /rankings`, `GET /rankings/categories/:categorySlug` |
| Stats       | `GET /stats/me` |
| Achievements| `GET /achievements/me` |
| Categories  | `GET /categories`, `GET /categories/:slug` |
| Map         | `GET /map/places` |

Veja o Swagger em `/docs` para os parâmetros completos.

## Scripts

| Script | Descrição |
| ------ | --------- |
| `npm run start:dev` | API em modo watch |
| `npm run build` | Build de produção (`dist/`) |
| `npm run prisma:migrate` | Cria/aplica migrations em dev |
| `npm run prisma:migrate:deploy` | Aplica migrations em produção |
| `npm run db:seed` | Popula o banco com dados iniciais |
| `npm run prisma:studio` | Abre o Prisma Studio |
| `npm run typecheck` | Verifica tipos sem emitir |
