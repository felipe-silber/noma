# 07 · Modelo de dados e serviços sugeridos

**Dedução a partir das telas.** Não foi definido pelo design; ajuste ao seu backend.

```ts
type User = { id: string; username: string; name: string; avatarUrl?: string; bio?: string; city?: string; favoriteCuisines: string[]; reviewsCount: number; followersCount: number /* "seguindo" existe no banco mas NUNCA é exibido */ };
type Place = { id: string; name: string; cuisine: string; neighborhood: string; categories: string[]; priceAvg: number; rating: number; ratingFood: number; ratingService: number; ratingAmbience: number; photos: string[]; lat: number; lng: number; address: string; phone?: string; instagram?: string; hours: string; openNow: boolean };
type Review = { id: string; userId: string; placeId: string; createdAt: string; rating: number /*0–5, 1 casa*/; food: number; service: number; ambience: number; text: string; photos: string[]; pricePerPerson?: number; tiktokUrl?: string; withUserIds: string[] };
type List = { id: string; ownerId: string; title: string; description?: string; ranked: boolean; items: { placeId: string; position?: number; note?: string }[] };
type SavedPlace = { userId: string; placeId: string; savedAt: string };      // aba Salvos › Lugares (lista única)
type SavedList  = { userId: string; listId: string; savedAt: string };       // aba Salvos › Listas › "Listas que você salvou"
type Follow = { followerId: string; followedId: string };
type Favorite = { userId: string; placeId: string; position: number };      // até 4, Perfil › Lugares favoritos
type Achievement = { key: string; tier?: 'bronze'|'prata'|'ouro'|'platina'; progress: number; goal: number; unlockedAt?: string };
type ThemeMode = 'light' | 'dark' | 'system';                                 // só preferência local
```
Não existe tipo `Notification`.

## Serviços (`src/services`), com mock primeiro
`auth`, `places` (busca, detalhe, filtros do mapa, contagem "Ver N lugares", destaques, recomendados), `reviews`, `lists`, `saved` (`toggleSavePlace`, `listSavedPlaces`, `toggleSaveList`), `users` (perfil, seguir/deixar de seguir, seguidores, pessoas sugeridas), `favorites`, `achievements`, `rankings`, `feed` (atividade dos amigos), `share` (stories).

## Consultas que as telas pedem
- Lugares **visitados** e **salvos por amigos** (filtro "só amigos"; `Estabelecimento-Amigos`).
- Contagem de lugares por filtro ("Ver N lugares").
- Distribuição de notas e cozinha favorita do usuário (estatísticas do Perfil).
- Atividade de amigos (avaliou / salvou / marcou você) para a Home e `Atividade-Amigos`.
- Listas em alta, destaques da semana, recomendados (paladar, perto, amigos adoraram).
- Lugares salvos ordenados por `savedAt` desc (Salvos › Lugares).

## Estados vazios
`Vazio-Salvos`, `Vazio-Busca`, `Vazio-Perfil`, `Vazio-Perfil-Sem-Listas`, `Vazio-Lista`, `Vazio-Avaliacoes`, `Vazio-Mapa`, `Favoritos-Vazio`. Cada um tem título, texto curto e uma ação.
