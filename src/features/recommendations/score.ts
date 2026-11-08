import type { CuisineType, Place, UserStats } from '@/types';
import { haversineKm } from '@/utils/geo';
import type { Coordinates } from '@/types';

/**
 * Recomendação de lugares e listas.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * TODA RECOMENDAÇÃO CARREGA O MOTIVO.
 *
 * Não existe aqui um número de relevância sem explicação. Cada candidato sai
 * com uma lista de `reasons`, e a tela mostra a primeira — "3 amigos foram",
 * "italiana, sua cozinha mais avaliada", "em Pinheiros, onde você mais vai".
 *
 * Isso não é enfeite. Recomendação com motivo visível é corrigível: quem lê
 * "porque você avalia italiana" entende por que aquilo apareceu e sabe o que
 * mudar. Um número opaco só pode ser aceito ou ignorado.
 *
 * ESTE MÓDULO É PURO. Nenhuma chamada de rede, nenhum hook, nada de React —
 * só dados entrando e uma lista ordenada saindo. É o que permite movê-lo
 * para o backend quando o catálogo crescer, sem reescrever a lógica: hoje
 * ele roda sobre as ~100 primeiras linhas que a tela já tinha em mãos, e o
 * dia em que forem 5 mil a mesma função vira uma consulta ordenada.
 * ──────────────────────────────────────────────────────────────────────────
 *
 * A filtragem colaborativa ("quem gostou disso gostou daquilo") ficou de
 * fora de propósito: precisa de um volume de avaliações que o app ainda não
 * tem, e produz sugestões que não dá para explicar numa linha.
 */

/** Por que um item foi recomendado. A tela mostra a de maior peso. */
export interface Reason {
  /** Texto curto, pronto para a tela. */
  label: string;
  /** Quanto este motivo soma à pontuação. */
  weight: number;
}

export interface Scored<T> {
  item: T;
  score: number;
  /** Ordenados do mais forte para o mais fraco. */
  reasons: Reason[];
}

/*
 * Pesos.
 *
 * A ordem entre eles importa mais que os valores: um amigo que foi vale
 * mais que qualquer afinidade de gosto, porque é a premissa do produto
 * (§1, "social primeiro"). Proximidade entra por último — ela desempata,
 * não decide.
 */
const W = {
  /** Por amigo que avaliou, até o teto abaixo. */
  friend: 40,
  maxFriends: 3,
  /** Cozinha entre as mais avaliadas pela pessoa. */
  cuisine: 25,
  /** Bairro entre os mais frequentados pela pessoa. */
  neighborhood: 18,
  /** Nota da comunidade, proporcional (0 a 5 → 0 a 15). */
  rating: 3,
  /** Volume de avaliações, com retorno decrescente. */
  reviewVolume: 8,
  /** Até 12, caindo com a distância. */
  proximity: 12,
} as const;

export interface PlaceContext {
  /** Estatísticas de quem está olhando — define a afinidade de gosto. */
  stats?: Pick<UserStats, 'topCuisines' | 'topNeighborhoods'>;
  /** Posição atual, quando houver. */
  location?: Coordinates | null;
  /** Lugares que a pessoa já avaliou: não se recomenda o que ela conhece. */
  reviewedPlaceIds?: ReadonlySet<string>;
  /** Lugares já salvos: idem. */
  savedPlaceIds?: ReadonlySet<string>;
}

/**
 * Nome legível da cozinha, para compor o motivo.
 *
 * Recebe `CuisineType` em vez de `string` porque é o que `utils/format`
 * exporta — e porque um tipo largo aqui esconderia um id inválido chegando
 * de uma fonte nova.
 */
type CuisineLabeller = (c: CuisineType) => string;

export function scorePlaces(
  places: readonly Place[],
  ctx: PlaceContext,
  cuisineLabel: CuisineLabeller,
): Scored<Place>[] {
  const topCuisines = new Map(
    (ctx.stats?.topCuisines ?? []).map((c, i) => [c.cuisine, i] as const),
  );
  const topNeighborhoods = new Map(
    (ctx.stats?.topNeighborhoods ?? []).map((n, i) => [n.neighborhood, i]),
  );

  const out: Scored<Place>[] = [];

  for (const place of places) {
    // Já conhece: recomendar é sugerir o que a pessoa ainda não viu.
    if (ctx.reviewedPlaceIds?.has(place.id)) continue;
    if (ctx.savedPlaceIds?.has(place.id)) continue;

    const reasons: Reason[] = [];
    let score = 0;

    // ── Sinal social ────────────────────────────────────────────────
    const friends = place.friendsVisitedIds?.length ?? 0;
    if (friends > 0) {
      const weight = Math.min(friends, W.maxFriends) * W.friend;
      score += weight;
      reasons.push({
        label: friends === 1 ? '1 amigo avaliou' : `${friends} amigos avaliaram`,
        weight,
      });
    }

    // ── Afinidade de gosto ──────────────────────────────────────────
    for (const c of place.cuisine) {
      const rank = topCuisines.get(c);
      if (rank === undefined) continue;
      // A primeira cozinha da pessoa pesa mais que a terceira.
      const weight = W.cuisine / (rank + 1);
      score += weight;
      reasons.push({
        label:
          rank === 0
            ? `${cuisineLabel(c)}, sua cozinha mais avaliada`
            : `Você costuma avaliar ${cuisineLabel(c).toLowerCase()}`,
        weight,
      });
      break;
    }

    const nRank = topNeighborhoods.get(place.neighborhood);
    if (nRank !== undefined) {
      const weight = W.neighborhood / (nRank + 1);
      score += weight;
      reasons.push({
        label: `Em ${place.neighborhood}, onde você mais vai`,
        weight,
      });
    }

    // ── Qualidade ───────────────────────────────────────────────────
    // Só conta com avaliação de verdade: nota herdada da fonte aberta não
    // é opinião de ninguém.
    if (place.reviewCount > 0) {
      score += place.averageOverallRating * W.rating;
      // Retorno decrescente: a diferença entre 5 e 50 avaliações importa
      // muito mais que entre 200 e 245.
      score += Math.log10(place.reviewCount + 1) * W.reviewVolume;

      if (place.averageOverallRating >= 4.5 && place.reviewCount >= 10) {
        reasons.push({
          label: `Nota ${place.averageOverallRating.toFixed(1).replace('.', ',')} na comunidade`,
          weight: 1,
        });
      }
    }

    // ── Proximidade ─────────────────────────────────────────────────
    if (ctx.location) {
      const km = haversineKm(ctx.location, place.coordinates);
      // Cai a zero por volta de 6 km: além disso a distância deixa de
      // diferenciar — tudo está "longe".
      const weight = Math.max(0, W.proximity * (1 - km / 6));
      score += weight;
      if (km <= 1.5) {
        reasons.push({
          label: km < 1 ? 'A poucos minutos de você' : 'Perto de você',
          weight: weight / 2,
        });
      }
    }

    if (score <= 0) continue;

    reasons.sort((a, b) => b.weight - a.weight);
    out.push({ item: place, score, reasons });
  }

  return out.sort((a, b) => b.score - a.score);
}

export interface ListContext {
  /** Ids de quem a pessoa segue. */
  followingIds?: ReadonlySet<string>;
  /** Listas que ela já salvou. */
  savedListIds?: ReadonlySet<string>;
  /** A própria pessoa — não se recomenda a lista de alguém para ele mesmo. */
  viewerId?: string;
  /** Cozinhas que ela mais avalia, para casar com o conteúdo da lista. */
  stats?: Pick<UserStats, 'topCuisines'>;
}

export interface ListCandidate {
  id: string;
  title: string;
  creatorId?: string;
  creatorName?: string;
  coverImage?: string | null;
  placeIds: readonly string[];
  likes?: number;
}

const LW = {
  /** Lista de alguém que a pessoa segue. */
  followed: 50,
  /** Cada lugar da lista que casa com uma cozinha favorita. */
  cuisineMatch: 10,
  maxCuisineMatches: 4,
  /** Popularidade, com retorno decrescente. */
  likes: 10,
  /** Listas com muito poucos lugares não valem a recomendação. */
  minPlaces: 3,
} as const;

/**
 * Listas recomendadas.
 *
 * O eixo aqui não é gosto, é AUTORIA. A melhor recomendação de lista é "de
 * alguém que você segue" — é por isso que o peso de `followed` sozinho
 * supera qualquer combinação dos outros. Curadoria vale pelo curador.
 */
export function scoreLists(
  lists: readonly ListCandidate[],
  placeById: (id: string) => Place | undefined,
  ctx: ListContext,
  cuisineLabel: CuisineLabeller,
): Scored<ListCandidate>[] {
  const favourite = new Set<CuisineType>((ctx.stats?.topCuisines ?? []).map((c) => c.cuisine));
  const out: Scored<ListCandidate>[] = [];

  for (const list of lists) {
    if (list.creatorId && list.creatorId === ctx.viewerId) continue;
    if (ctx.savedListIds?.has(list.id)) continue;
    if (list.placeIds.length < LW.minPlaces) continue;

    const reasons: Reason[] = [];
    let score = 0;

    if (list.creatorId && ctx.followingIds?.has(list.creatorId)) {
      score += LW.followed;
      reasons.push({
        label: list.creatorName ? `De ${list.creatorName}, que você segue` : 'De quem você segue',
        weight: LW.followed,
      });
    }

    if (favourite.size > 0) {
      const matched = new Set<CuisineType>();
      for (const id of list.placeIds) {
        const place = placeById(id);
        if (!place) continue;
        for (const c of place.cuisine) if (favourite.has(c)) matched.add(c);
      }
      if (matched.size > 0) {
        const weight = Math.min(matched.size, LW.maxCuisineMatches) * LW.cuisineMatch;
        score += weight;
        const first = [...matched][0];
        reasons.push({
          label: `Tem ${cuisineLabel(first).toLowerCase()}, que você avalia`,
          weight,
        });
      }
    }

    if (list.likes && list.likes > 0) {
      score += Math.log10(list.likes + 1) * LW.likes;
      if (list.likes >= 100) {
        reasons.push({ label: `${list.likes} pessoas salvaram`, weight: 1 });
      }
    }

    if (score <= 0) continue;

    reasons.sort((a, b) => b.weight - a.weight);
    out.push({ item: list, score, reasons });
  }

  return out.sort((a, b) => b.score - a.score);
}
