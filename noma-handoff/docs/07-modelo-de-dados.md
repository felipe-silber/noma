# 07 · Modelo de dados sugerido

**Sugestão deduzida das telas.** Não foi definida pelo design; ajuste ao seu backend.

```ts
type User = { id; username; name; avatarUrl; bio?; reviewsCount; followersCount; /* following existe, mas nunca é exibido */ }
type Place = { id; name; cuisine; neighborhood; priceAvg: number; rating: number; ratingFood; ratingService; ratingAmbience; photos: string[]; lat; lng; address; phone; instagram?; hours; openNow: boolean; categories: string[] }
type Review = { id; userId; placeId; createdAt; rating: number /*0-5, 1 casa*/; food; service; ambience; text; photos: string[]; avgPricePerPerson?: number; tiktokUrl?: string; withUserIds: string[] }
type List = { id; ownerId; title; description?; coverUrl?; ranked: boolean; items: { placeId; position?; note? }[] }
type Saved = { userId; placeId?; listId? }       // aba Salvos
type Follow = { followerId; followedId }
type Notification = { id; type: 'follow'|'like'|'achievement'|'friend_review'|...; createdAt; read }
type Achievement = { key; tier?: 'bronze'|'prata'|'ouro'|'platina'; progress; goal; unlockedAt? }
```

Consultas que as telas pedem: lugares **visitados por amigos** (filtro do mapa), contagem de lugares por filtro ("Ver N lugares"), distribuição de notas e cozinha favorita do usuário (estatísticas do perfil), atividade de amigos (Home), listas em alta (Home/Explorar).
