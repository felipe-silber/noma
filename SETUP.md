# noma — integração front + back + banco

Arquitetura escolhida:

```
App (Expo)  ──login──▶  Firebase Auth        (identidade: email/senha e Google)
     │                        │
     │  Authorization: Bearer <ID token>
     ▼                        ▼
API NestJS  ──valida o token com o Firebase Admin──▶  Postgres (Prisma)
                                                      perfis, lugares, reviews,
                                                      listas, favoritos, salvos
```

O Firebase guarda **só a identidade**. Todo o conteúdo do app continua no
Postgres, e cada conta do Firebase vira uma linha em `User` (ligada por
`firebaseUid`) na primeira requisição autenticada.

---

## Passo 1 — Banco de dados no Neon (10 min)

1. Crie a conta em <https://neon.tech> → **New Project** (região `AWS us-east-1`
   ou `sa-east-1` se quiser latência menor no Brasil).
2. Em **Connection string**, copie a URL no formato
   `postgresql://usuario:senha@ep-xxx.neon.tech/neondb?sslmode=require`.
3. No arquivo `backend/.env`, cole em `DATABASE_URL` (mantenha o `?sslmode=require`).
4. Rode as migrations e o seed:

```bash
cd backend
npm install
npm run prisma:generate
npm run prisma:migrate:deploy   # cria as tabelas (init + firebase_auth)
npm run db:seed                 # popula lugares, reviews, listas, conquistas…
```

> O `db:seed` cria usuários de exemplo (inclusive `felipe@noma.app`) **sem
> senha** — quem cuida de senha agora é o Firebase. Veja o passo 4.

---

## Passo 2 — Projeto no Firebase (15 min)

1. <https://console.firebase.google.com> → **Adicionar projeto** (ex.: `noma`).
   Pode desativar o Google Analytics.
2. **Build > Authentication > Get started** e ative os provedores:
   - **Email/senha**
   - **Google** (escolha um email de suporte; isso cria o *Web client ID*
     automaticamente no Google Cloud)
3. **Configurações do projeto (⚙️) > Seus apps > Web (`</>`)** → registre um app
   (apelido `noma`). Copie o objeto `firebaseConfig` que aparece.
4. Preencha no `.env` da **raiz** do projeto (não é o do backend):

```
EXPO_PUBLIC_FIREBASE_API_KEY=AIza...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=noma-xxxx.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=noma-xxxx
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=noma-xxxx.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123
```

5. **Configurações do projeto > Contas de serviço > Gerar nova chave privada**.
   Baixa um JSON. Copie três campos dele para o `backend/.env`:

```
FIREBASE_PROJECT_ID="noma-xxxx"                       # project_id
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-...@..."     # client_email
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n"
```

> A chave privada tem que ficar **em uma linha só**, entre aspas duplas, com os
> `\n` escapados exatamente como vêm no JSON. Nunca commite esse arquivo.

---

## Passo 3 — Login com Google (10 min)

O provedor Google do Firebase já criou o *Web client*. Para o app nativo você
precisa de um client ID por plataforma:

1. <https://console.cloud.google.com/apis/credentials> (selecione o mesmo
   projeto do Firebase) → **Criar credenciais > ID do cliente OAuth**.
2. Crie um **iOS** com o bundle `br.com.noma.app` e um **Android** com o pacote
   `br.com.noma.app` + a SHA-1 do seu keystore de debug:

```bash
keytool -keystore ~/.android/debug.keystore -list -v -alias androiddebugkey \
  -storepass android -keypass android | grep SHA1
```

3. Copie os três IDs para o `.env` da raiz:

```
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=...apps.googleusercontent.com     # obrigatório
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=...apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=...apps.googleusercontent.com
```

4. **Só para iOS**, adicione o *reversed client ID* no `app.json` (é o iOS
   client ID invertido, algo como `com.googleusercontent.apps.123-abc`):

```jsonc
"ios": {
  "bundleIdentifier": "br.com.noma.app",
  "infoPlist": {
    "CFBundleURLTypes": [
      { "CFBundleURLSchemes": ["com.googleusercontent.apps.SEU-IOS-CLIENT-ID"] }
    ]
  }
}
```

5. Rebuild do dev client (o app já precisa de dev build por causa do mapa):

```bash
npx expo prebuild --clean
npx expo run:ios      # ou run:android
```

> Sem os client IDs o botão "Continuar com Google" avisa que falta configurar —
> o login por email/senha continua funcionando normalmente.

---

## Passo 4 — Primeiro login

1. Suba a API: `cd backend && npm run start:dev`
2. `EXPO_PUBLIC_API_URL` pode ficar como `http://localhost:3333/api`: em
   desenvolvimento o app troca automaticamente pelo IP da máquina que serve o
   Metro, então funciona igual no simulador, no emulador Android e no celular
   físico. A URL efetiva aparece no log do Metro (`[noma] API: ...`).
3. Rode o app: `npx expo start`
4. Crie a conta pelo próprio app (email/senha ou Google). O backend provisiona a
   linha em `User` e devolve o perfil.

**Para entrar como o usuário do seed** (com todas as reviews/listas de exemplo):
no console do Firebase, **Authentication > Users > Add user**, com email
`felipe@noma.app` e a senha que você quiser. Ao entrar, o backend encontra a
linha existente por email e liga o `firebaseUid` nela.

---

## Passo 5 — Popular o banco com lugares reais de São Paulo

Duas fontes combinadas: o **OpenStreetMap** dá a lista de estabelecimentos
(nome, categoria, endereço, horário) e o **Foursquare** completa com as fotos.

### Passo 5.1 — Lista de lugares com o OpenStreetMap

O seed traz 23 lugares de exemplo. Para encher o app com bares e restaurantes de
verdade:

```bash
cd backend
npm run db:import:osm -- --dry-run                 # mostra o que viria, sem gravar
npm run db:import:osm -- --limit 800               # SP tem ~4.4 mil lugares com nome
npm run db:import:osm -- --bairro "Pinheiros"      # só um bairro
npm run db:import:osm -- --city "Campinas"         # outra cidade
```

O script é idempotente (roda quantas vezes quiser: usa `upsert` por id do OSM) e
nunca sobrescreve os agregados de reviews já calculados.

Depois de importar, crie as **categorias** da aba Explorar (também idempotente —
faz upsert por slug e não apaga nada):

```bash
npm run db:seed:categories
```

Ele imprime quantos lugares caíram em cada categoria. Categorias sem nenhum
lugar não aparecem no app.

E as **conquistas** (29 no catálogo, também idempotente):

```bash
npm run db:seed:achievements
```

As regras de progresso ficam em `src/achievements/achievement-catalog.ts` —
adicionar uma conquista nova é declarar a definição lá e rodar o script de novo.
O progresso é recalculado a cada review publicada.

### Passo 5.2 — Fotos com o Foursquare

O OSM praticamente não tem foto (medido em São Paulo: **3** lugares com a tag
`image` em 4.362). Então as fotos vêm do Foursquare, e o script trabalha em
duas fases porque **a API cobra por campo**:

| Fase | O que faz | Custo |
| --- | --- | --- |
| 1. Match | acha o lugar por nome + coordenada e salva o `fsq_place_id` | **grátis** |
| 2. Fotos | `/places/{id}/photos` | **Premium — exige créditos** |

```bash
# backend/.env: FOURSQUARE_SERVICE_KEY="..."
npm run db:enrich:fsq -- --dry-run --limit 20   # simula, não grava
npm run db:enrich:fsq -- --match-only           # só a fase gratuita
npm run db:enrich:fsq -- --limit 300            # match + fotos (precisa de crédito)
npm run db:enrich:fsq -- --radius 250           # afrouxa o match (padrão 150m)
```

**Sem crédito na conta**, a fase 2 devolve `429` com *"Your account has no API
credits remaining"*. O script detecta isso, avisa uma vez e **continua a fase
gratuita** — cada lugar sai com o `foursquareId` gravado. No dia em que você
habilitar créditos em <https://foursquare.com/developers/orgs> → Billing, basta
rodar de novo: ele pula a busca (já tem o id) e vai direto nas fotos.

Como pegar a chave: <https://foursquare.com/developers> → crie um projeto →
**Settings > Service API Keys > Generate Service API Key**. Copie na hora, ela
não é exibida de novo.

**Como o match funciona:** busca com `query=<nome>` + `ll=<lat,lng>` num raio de
150 m, compara os nomes ignorando acento e palavras genéricas ("restaurante",
"bar", "padaria") e só aceita com 50%+ de semelhança. Numa amostra real de 8
lugares de Pinheiros, 4 casaram ("Bar Astor" → "Bar Astor | SubAstor", 88%) e 4
ficaram sem correspondência — sem candidato bom, o lugar fica sem foto em vez de
receber a foto errada.

**O que ele grava:** `foursquareId` sempre; `coverImageUrl` + até 5 `photos`
(URLs do CDN, montadas como `prefix + 800x600 + suffix`) quando houver crédito.
**Não** toca em nota nem em nada calculado a partir das reviews — as notas do
noma continuam vindo só dos seus usuários.

### Licenças e créditos

| Fonte | Custo | Pode guardar no seu banco? | Cobertura medida em SP |
| --- | --- | --- | --- |
| **OpenStreetMap (Overpass)** | grátis, sem chave | **Sim** (ODbL — exige crédito) | 4.362 lugares com nome; 52% com cozinha, 67% com endereço, ~0% com foto |
| **Foursquare Places** | busca grátis; fotos exigem créditos | Sim (as fotos são servidas pelo CDN deles) | boa, com fotos |
| Google Places | pago | **Não** — os termos proíbem armazenar/cachear | excelente |
| Dados abertos CNPJ (Receita) | grátis | Sim | completa em endereço, sem foto/cozinha |

As duas fontes exigem atribuição, e ela já está no app em **Configurações >
Créditos**: "© colaboradores do OpenStreetMap" e "Powered by Foursquare". As
fotos são referenciadas pela URL do CDN do Foursquare (não são re-hospedadas),
que é o uso previsto. Antes de publicar na loja, vale reler a política de
desenvolvedor deles — os termos mudam junto com a API.

---

## Passo 6 — Publicação (quando chegar a hora)

- **API**: Railway, Render ou Fly.io. Suba as mesmas variáveis do `backend/.env`
  e rode `npm run prisma:migrate:deploy` no deploy. Aponte `FRONTEND_URL` para o
  domínio do app (CORS).
- **App**: `eas build`. Lembre de trocar `EXPO_PUBLIC_API_URL` para a URL de
  produção e de adicionar a SHA-1 do keystore de release nos client IDs do
  Google.

---

## Variáveis de ambiente — resumo

| Arquivo        | Variável | Para quê |
| -------------- | -------- | -------- |
| `.env` (raiz)  | `EXPO_PUBLIC_API_URL` | endereço da API |
| | `EXPO_PUBLIC_USE_MOCKS` | `true` volta a usar dados de exemplo quando a API falha |
| | `EXPO_PUBLIC_FIREBASE_*` | config pública do Firebase |
| | `EXPO_PUBLIC_GOOGLE_*_CLIENT_ID` | login com Google |
| `backend/.env` | `DATABASE_URL` | Postgres (Neon) |
| | `FOURSQUARE_SERVICE_KEY` | fotos dos lugares (só os scripts usam) |
| | `FIREBASE_PROJECT_ID` / `_CLIENT_EMAIL` / `_PRIVATE_KEY` | validação do ID token |
| | `FRONTEND_URL` | origens liberadas no CORS |
| | `PORT` | porta da API (3333) |

---

## Como o app se comporta agora

- **Sem mocks por padrão.** Se a API não responde, as telas mostram os *empty
  states* em vez de dados fictícios. Para desenvolver a UI sem backend, use
  `EXPO_PUBLIC_USE_MOCKS=true`.
- **Sessão persistente.** O Firebase guarda a sessão no AsyncStorage e renova o
  ID token sozinho; o cliente HTTP pega o token válido a cada requisição.
- **Erro de login aparece na tela.** Não existe mais o "modo offline" que
  deixava entrar sem backend.

## Checklist rápido

- [ ] `DATABASE_URL` do Neon no `backend/.env`
- [ ] `npm run prisma:migrate:deploy` + `npm run db:seed`
- [ ] Provedores Email/senha e Google ativados no Firebase
- [ ] `EXPO_PUBLIC_FIREBASE_*` no `.env` da raiz
- [ ] Service account (3 variáveis) no `backend/.env`
- [ ] Client IDs do Google + reversed client ID no `app.json`
- [ ] `npx expo prebuild --clean && npx expo run:ios`
- [ ] `npm run db:import:osm` (lugares) + `npm run db:enrich:fsq --match-only` (grátis)
- [ ] créditos no Foursquare, se quiser as fotos: `npm run db:enrich:fsq`

---

## Google Places (New) — cobertura de catálogo e fotografia

O Google não substitui o catálogo da noma: ele encontra o que ainda não existe
aqui e empresta uma foto enquanto não houver uma própria. Notas, reviews,
listas e rankings continuam sendo só da noma.

**Como funciona na prática**

1. A pessoa digita → o app consulta `/places/discover` (banco da noma,
   tolerante a acento e a erro de digitação). Isso não custa nada.
2. Se não achar o que queria, toca em **"Ver mais lugares"** → aí sim o backend
   chama o Autocomplete do Google.
3. Ao escolher um resultado externo, `/places/external/resolve` cria o lugar na
   noma com nome, endereço e coordenada já preenchidos — ninguém digita isso à
   mão. Da próxima busca em diante, o lugar vem do banco.

**Configuração**

1. No Google Cloud, habilite **Places API (New)** e crie uma chave.
2. Restrinja a chave a essa API. Ela fica **só no backend** (`GOOGLE_PLACES_API_KEY`);
   o app nunca a enxerga.
3. Configure quotas por minuto e alertas de orçamento (sugestão: US$ 25, 50 e
   100). Um bug de frontend não deve conseguir gerar requisições sem teto.
4. Rode a migração: `cd backend && npm run prisma:migrate:deploy`.
   Ela cria as extensões `unaccent` e `pg_trgm`, as tabelas `PlaceImage` e
   `PlacesApiUsage` e preenche `normalizedName` do catálogo que já existe.

Sem `GOOGLE_PLACES_API_KEY` o app funciona normalmente — só com o catálogo
próprio, e o botão "Ver mais lugares" não aparece.

**Controles de custo que não devem ser removidos**

| Onde | O quê |
| --- | --- |
| `GooglePlacesProvider` | field masks explícitas (nunca `*`), cache curto e deduplicação de chamadas em voo |
| `usePlaceSearch` | debounce de 400 ms, mínimo de 3 caracteres, cancelamento da chamada anterior, session token por sessão de digitação |
| `PlaceSearchService` | foto só para os candidatos realmente visíveis (5 por padrão) |

**Operação**

- `GET /places/admin/metrics` — consumo da API, `local_search_hit_rate` (quanto
  da busca a noma já resolve sozinha) e cobertura de fotografia.
- `GET /places/admin/missing-photo` — fila de lugares ainda sem foto real.
- Acesso por `ADMIN_USER_IDS` no `backend/.env` (vazio = ninguém entra).

---

## Cobertura do catálogo (`npm run db:google`)

A estratégia é gastar onde vira produto. Quatro tarefas, da mais barata para a
mais cara:

```bash
npm run db:google -- status                  # onde a cobertura está
npm run db:google -- link    --limit 2000    # GRÁTIS — descobre o place_id
npm run db:google -- link --retry-unmatched --limit 500   # 2ª passada nos que não casaram
npm run db:google -- photos  --limit 200     # PAGO  — foto para quem não tem
npm run db:google -- refresh --limit 100     # PAGO  — renova cache vencido
npm run db:google -- purge   --limit 500     # dry-run; use --apply para valer
```

**Por que `link` é grátis:** Text Search com a field mask `places.id` sozinha
cai no SKU "IDs Only", que não é cobrado. Não acrescente campo nenhum nessa
máscara — qualquer campo a mais muda a faixa de preço.

**Segunda passada (`--retry-unmatched`).** O que mais impede um lugar real de
casar é o endereço do OSM estar errado ou abreviado de um jeito que o Google
não reconhece. Essa passada busca só por **nome + bairro**, que casa muito
mais — e por isso confere a coordenada do candidato antes de aceitar (Place
Details pedindo só `location`, a faixa barata: 10 mil grátis por mês). Acima de
400 m de distância o vínculo é recusado: vincular o estabelecimento errado é
pior do que não vincular, porque a foto e o refresh passam a ser de outro lugar
e ninguém percebe.

**Foto sob demanda.** Além do backfill acima, abrir a página de um lugar sem
foto dispara o enriquecimento em segundo plano (`PlacesService.findOne` →
`enrichPhotoInBackground`). A página responde na hora com o fallback e a foto
aparece na visita seguinte. É o que faz a cobertura crescer sem nunca pagar por
lugar que ninguém abre.

**Teto de gasto.** `GOOGLE_PLACES_DAILY_BUDGET` (padrão 2000) limita as
chamadas cobradas por dia, por instância. Ao estourar, a busca externa desliga
e o app segue com o catálogo próprio. É a trava da aplicação; as quotas do
Google Cloud continuam sendo a trava dura.

## Lugar fechado some do mapa

Todo Place Details que pagamos já devolve `businessStatus` — está na field mask
desde o início. Em vez de guardar esse valor (que seria mais um cache a
renovar), guardamos a **conclusão**: `Place.hiddenReason`. É conteúdo da noma,
não vence, e não depende de contrato com ninguém.

- Fechado **definitivamente** → sai do mapa, da home e da busca.
- Fechado **temporariamente** → sai das vitrines, mas continua achável na busca.
- Em qualquer caso o lugar **não é apagado**: a página dele mostra um aviso e as
  avaliações de quem esteve lá continuam valendo.
- Lugar escondido à mão (duplicata, denúncia) não volta a aparecer sozinho
  porque o Google disse que está aberto.

A detecção acontece de carona no enriquecimento de foto e no `refresh`, sem
nenhuma chamada a mais.

## O que fica guardado para sempre, e o que vence

| Dado | Vive quanto |
| --- | --- |
| Reviews, notas, listas, fotos de usuário | para sempre — é conteúdo da noma |
| `googlePlaceId` | para sempre — é a exceção explícita dos termos |
| Nome/endereço/coordenada **de fonte aberta** (Overture, OSM) | para sempre |
| Os mesmos campos **vindos da Places API** | cache: renovado em 25 dias |
| URL de foto do Google | ~50 min, renovada sob demanda pelo `photoResource` |

A diferença entre as duas linhas do meio está em `Place.fieldSources`, que
guarda a procedência campo a campo (veja `src/places/provenance.ts`). Um campo
corrigido por um usuário vira `noma_user` e nunca mais é sobrescrito — e quando
nenhum campo depende mais do Google o lugar está **emancipado** e sai do ciclo
de refresh.

Os 28.500 lugares do catálogo vieram de fonte aberta: a descrição deles é nossa
para guardar sem prazo, e do Google vem só a fotografia.
