# noma

MVP de uma rede social para bares e restaurantes — Letterboxd da gastronomia.

## Stack

- **Expo SDK 51** + **React Native 0.74** + **TypeScript estrito**
- **expo-router** (file-based routing, deep linking pronto)
- **react-native-safe-area-context**, **react-native-svg** (ícones), **react-native-maps** (preparado para integração)
- **expo-location** para descoberta por proximidade
- Estado global com **React Context** (substituível por Zustand/Redux quando crescer)
- Visual: paleta cream/dark + serif para títulos editoriais

## Setup

```bash
cd /Users/felipesilber/Documents/noma-oficial
npm install
npx expo start
```

Pressione `i` para iOS Simulator, `a` para Android, ou escaneie o QR code com o app Expo Go.

## Estrutura

```
noma-oficial/
├── app.json              # config Expo
├── package.json
├── app/                  # rotas (expo-router)
│   ├── _layout.tsx       # root: providers + stack
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   └── sign-in.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx   # bottom tabs
│   │   ├── index.tsx     # Home (feed + recomendações)
│   │   ├── explore.tsx   # Mapa + filtros
│   │   ├── saved.tsx     # Listas (quero ir / favoritos / visitados)
│   │   └── profile.tsx   # Perfil + stats
│   ├── place/[id].tsx    # Detalhe do lugar
│   ├── user/[id].tsx     # Perfil de outro usuário
│   ├── review/new.tsx    # Nova avaliação (modal)
│   └── ranking.tsx
└── src/
    ├── theme/            # cores, tipografia, espaçamento
    ├── types/            # tipos TS (Place, Review, User, etc.)
    ├── data/             # dados mockados
    ├── store/            # AppContext (state global)
    ├── utils/            # formatadores
    └── components/       # componentes reutilizáveis
```

## Modelo de dados

```ts
User { id, username, name, avatar, bio, city, badges, followers, following, reviewCount }

Place {
  id, name, category (restaurant|bar|cafe|bakery|rooftop|wine_bar|speakeasy),
  cuisine[], priceLevel (1-4), rating, reviewCount,
  address, neighborhood, city, coordinates,
  coverImage, photos[], description, rank?, friendsVisitedIds?
}

Review { id, placeId, userId, rating, text, tags[], photos[], visitDate, createdAt, likeCount, commentCount }

SavedPlace { placeId, listType: 'want_to_go'|'favorites'|'visited', savedAt }

Badge { id, label, description, icon }
```

Tipos em `src/types/index.ts`. Dados de seed em `src/data/`.

## Fluxos principais

1. **Descobrir → Avaliar:** Home/Explorar → tocar em um lugar → "Avaliar" → modal de review → publica e volta ao feed.
2. **Salvar para depois:** Detalhe do lugar → ícone de bookmark salva em "Quero ir". A tab "Salvos" mostra três listas.
3. **Acompanhar amigos:** Home traz reviews de quem você segue. Tocar no avatar abre o perfil. Curtir/comentar é inline.
4. **Ranking + gamificação:** Botão "Ranking" no Home abre 4 abas (Cidade / Restaurantes / Bares / Amigos). Badges aparecem no perfil.
5. **Auth:** `/(auth)/sign-in` permite entrar, criar conta ou continuar como convidado (modo MVP sem backend).

## Componentes principais

- `PlaceCard` (3 variantes: `large`, `compact`, `list`) — peça central do app
- `ReviewCard` — review com autor, lugar, foto, tags, curtidas
- `RatingStars` — sistema de estrelas com fração
- `Avatar`, `Badge`, `BadgeChip`, `FilterChip`, `Button`, `Divider`
- `SectionHeader` — títulos editoriais com overline
- `CuisineBar`, `ActivityChart` — visualizações de estatísticas no perfil
- `ScreenHeader` — header com back/título/ação

## Integrações futuras

| API | Onde plugar |
| --- | --- |
| **Google Places / Foursquare** | `src/data/places.ts` — substituir mock por fetch + cache |
| **Mapbox / Google Maps** | `app/(tabs)/explore.tsx` — substituir `MapPlaceholder` por `MapView` do `react-native-maps` |
| **Backend (Supabase / Firebase)** | `src/store/AppContext.tsx` — trocar `useState` por chamadas remotas; manter a mesma API de actions |
| **Auth (Apple / Google / Email)** | `app/(auth)/sign-in.tsx` |
| **Push notifications** | `expo-notifications` para curtidas / comentários |

## Próximos passos sugeridos

- Persistir estado com `AsyncStorage`
- Câmera para fotos de review (`expo-image-picker`)
- Comentários (UI já listada no card)
- Localização real e cálculo de distância via `expo-location`
- Custom fonts (Playfair Display + Inter) via `expo-font`
