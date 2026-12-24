# Publicação da noma

O que é preciso para colocar o app no ar, na ordem em que as coisas dependem
umas das outras. Cada passo diz onde se faz.

## 1. Backend

**Atalho:** o `render.yaml` da raiz descreve o serviço. No Render: *New + › Blueprint*,
escolha o repositório, e ele só pergunta os valores secretos.

Qualquer host que rode uma imagem Docker (Railway, Render, Fly.io). A imagem
está em `backend/Dockerfile`; na subida ela aplica as migrações pendentes e
inicia a API na porta `3333`.

**Rota de saúde:** `GET /api/health` — responde `200` só quando o banco
responde. Configure-a como health check do host.

**Variáveis de ambiente** (o `backend/.env.example` explica cada uma):

| Variável | Obrigatória | Observação |
|---|---|---|
| `DATABASE_URL` | sim | Neon **com** pooler (`-pooler` no host). |
| `DIRECT_URL` | sim | Neon **sem** pooler. Só as migrações usam; com o pooler, `migrate deploy` estoura o tempo esperando um lock (P1002). |
| `NODE_ENV` | sim | `production`. Fecha o Swagger e ativa a CORS restrita. |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | sim | Conta de serviço do Firebase. Sem elas ninguém entra. |
| `GOOGLE_PLACES_API_KEY` | não | Sem ela não há foto nem horário do Google. |
| `GOOGLE_PLACES_DAILY_BUDGET` | não | Teto diário de chamadas cobradas. Padrão 2000. |
| `GOOGLE_CARD_PHOTO_LIMIT` | não | Fotos do Google por listagem. Padrão 12. |
| `ADMIN_USER_IDS` | sim, na prática | Ids de quem modera. Sem isso a fila de denúncias fica inacessível — e a Apple exige agir sobre denúncias em 24 h. |
| `SENTRY_DSN` | recomendada | Sem ela, erros de produção só aparecem no log do host. |

Depois do deploy, confira: `curl https://SEU-DOMINIO/api/health`.

## 2. Firebase (console)

1. **Authentication › Provedores**: habilite *Apple* e *Google*.
   - Apple: precisa do Services ID e da chave do Sign in with Apple, criados
     no Apple Developer (passo 4).
2. **Storage**: ative, e publique as regras:
   `firebase deploy --only storage`. Sem isso o envio de foto falha.

## 3. App (EAS)

```bash
npm install -g eas-cli
eas login
eas init                     # liga o projeto ao EAS e grava o projectId
```

**Variáveis** — cadastre no ambiente `production` do EAS
(`eas env:create --environment production`), com os valores de produção:

- `EXPO_PUBLIC_API_URL` — `https://SEU-DOMINIO/api`. Nunca `localhost`.
- `EXPO_PUBLIC_FIREBASE_*` — as seis do app da Web no Firebase.
- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` —
  login com Google. Sem o de iOS, o botão do Google não funciona no iPhone.
- `EXPO_PUBLIC_SENTRY_DSN` — recomendada.
- `EXPO_PUBLIC_USE_MOCKS` — `false`, ou não cadastre.

**Build e envio:**

```bash
eas build --platform ios --profile production
eas submit --platform ios --profile production   # manda para o TestFlight
```

O número do build sobe sozinho (`autoIncrement` + `appVersionSource: remote`).
A versão visível na loja é o `version` do `app.json`.

## 4. Apple

**Apple Developer › Certificates, Identifiers & Profiles**

- O App ID `br.com.noma.app` com a capacidade *Sign in with Apple*. O EAS
  costuma criar sozinho no primeiro build; confira se a capacidade ficou
  marcada.

**App Store Connect**

- Crie o app com o bundle `br.com.noma.app`.
- **Privacidade do app** (o "rótulo"): coleta email, nome, fotos, localização
  aproximada/precisa e conteúdo do usuário (avaliações), vinculados à
  identidade, **sem rastreamento**. Nada é usado para publicidade.
- **URL da política de privacidade**: publique `public/privacidade.html` e
  `public/termos.html` (gerados por `npm run build:legal`) num domínio seu e
  troque o email de contato em `src/content/legal.ts` antes.
- **Conta de teste para o revisor**: o app exige login. Crie um usuário de
  email e senha só para isso e informe em *App Review Information*.
- Capturas de tela, descrição, categoria (Comida e bebida) e classificação
  etária. Por ter conteúdo de usuário, responda que há conteúdo gerado por
  usuários, com denúncia e bloqueio.

**Antes de enviar para revisão:** instale o build do TestFlight num iPhone
real e teste login com Apple, login com Google, envio de foto, denúncia,
bloqueio e exclusão de conta. São os fluxos que dependem de configuração de
console, e nenhum deles roda no simulador do mesmo jeito.

## 5. Android

Ainda não testado em aparelho. Falta a `GOOGLE_MAPS_ANDROID_API_KEY` (sem ela
o mapa fica em branco) e o `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`. Pode ficar
para uma segunda etapa: nada no iOS depende disso.

## Dados de demonstração

Se rodou `npm run db:demo` no banco de produção, remova antes de abrir para o
público: `npm --prefix backend run db:demo -- --remove`.

## Domínio das páginas públicas (getnoma.com.br)

As páginas públicas (home, `/privacidade`, `/termos`) ficam no Firebase Hosting
e passam a responder em **https://getnoma.com.br**. O domínio é configurado nos
painéis, não no código:

1. Registro.br: domínio `getnoma.com.br` publicado e com renovação automática.
2. Firebase → Hosting → Adicionar domínio personalizado → copiar os registros
   (TXT e A) para a zona DNS no Registro.br.
3. Search Console: propriedade do tipo **Domínio** (`getnoma.com.br`), verificada
   por registro TXT.
4. Google Auth Platform → Branding: página inicial `https://getnoma.com.br`,
   privacidade `/privacidade`, termos `/termos`, domínio autorizado
   `getnoma.com.br`.
5. Firebase → Authentication → Configurações → Domínios autorizados: adicionar
   `getnoma.com.br`.
6. App Store Connect e Play Console: usar as mesmas URLs de privacidade e termos.

Conferência: `npm run check:prod -- <URL da API>/api https://getnoma.com.br`.
