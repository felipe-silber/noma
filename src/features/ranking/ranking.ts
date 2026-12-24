/**
 * Dados do Ranking (`noma-update-ranking/IMPLEMENTACAO.md`), vindos de
 * `GET /rankings/board`. Visitas = avaliações pela data da visita.
 */
import { apiClient } from '@/api';
import type { PlaceList, Place, User } from '@/types';
import { cuisineLabel } from '@/utils/format';

export type RankTipo = 'lugares' | 'listas' | 'pessoas';
export type RankPeriodo = 'semana' | 'mes' | 'ano' | 'sempre';

export interface RankItem {
  id: string;
  posicao: number;
  nome: string;
  subtitulo: string;
  fotoUrl?: string;
  /** Para a foto do lugar (fallback e crédito do Google). */
  place?: Place;
  valor: string;
  unidade: string;
  variacao: number | 'novo' | null;
}

interface MetricDef {
  key: string;
  label: string;
  title: string;
  /** Unidade exibida (a do servidor serve de padrão). */
  unit?: string;
}

export const METRICAS: Record<RankTipo, MetricDef[]> = {
  lugares: [
    { key: 'visited', label: 'Mais visitados', title: 'Mais visitados', unit: 'visitas' },
    { key: 'rated', label: 'Mais bem avaliados', title: 'Mais bem avaliados', unit: 'nota' },
    { key: 'saved', label: 'Mais salvos', title: 'Mais salvos', unit: 'salvos' },
    { key: 'trending', label: 'Em alta', title: 'Em alta', unit: 'vs. período anterior' },
  ],
  listas: [
    { key: 'saved', label: 'Mais salvas', title: 'Listas mais salvas', unit: 'salvos' },
    { key: 'trending', label: 'Em alta', title: 'Listas em alta', unit: 'vs. período anterior' },
    { key: 'places', label: 'Mais lugares', title: 'Listas com mais lugares', unit: 'lugares' },
  ],
  pessoas: [
    { key: 'reviews', label: 'Mais avaliações', title: 'Quem mais avaliou', unit: 'avaliações' },
    { key: 'followers', label: 'Mais seguidores', title: 'Mais seguidos', unit: 'seguidores' },
    { key: 'achievements', label: 'Mais conquistas', title: 'Mais conquistas', unit: 'conquistas' },
  ],
};

export const PERIODOS: { key: RankPeriodo; label: string; caption: string }[] = [
  { key: 'semana', label: 'Semana', caption: 'esta semana' },
  { key: 'mes', label: 'Mês', caption: 'este mês' },
  { key: 'ano', label: 'Ano', caption: 'este ano' },
  { key: 'sempre', label: 'Sempre', caption: 'de todos os tempos' },
];

const TYPE_API: Record<RankTipo, string> = { lugares: 'places', listas: 'lists', pessoas: 'people' };
const PERIOD_API: Record<RankPeriodo, string> = { semana: 'week', mes: 'month', ano: 'year', sempre: 'all' };

/** 2400 → "2,4 mil"; 880 → "880". */
export function fmtN(n: number): string {
  if (n >= 1000) {
    const k = n / 1000;
    return `${(k >= 10 ? Math.round(k) : Math.round(k * 10) / 10).toString().replace('.', ',')} mil`;
  }
  return String(n);
}

interface BoardItem {
  id: string;
  position: number;
  value: number;
  unit: string;
  variation: number | 'new' | null;
  place?: Place;
  list?: PlaceList & { creator?: User };
  user?: User;
}

export async function getRanking(params: {
  tipo: RankTipo;
  metrica: string;
  periodo: RankPeriodo;
  soAmigos: boolean;
  limite: number;
}): Promise<RankItem[]> {
  const res = await apiClient.get<{ items: BoardItem[] }>('/rankings/board', {
    type: TYPE_API[params.tipo],
    metric: params.metrica,
    period: PERIOD_API[params.periodo],
    friendsOnly: params.soAmigos ? 'true' : 'false',
    limit: params.limite,
  });
  const def = METRICAS[params.tipo].find((m) => m.key === params.metrica);
  return res.items.map((it) => {
    const valor =
      params.metrica === 'rated'
        ? `★ ${it.value.toFixed(1).replace('.', ',')}`
        : params.metrica === 'trending'
          ? `${it.value >= 0 ? '+' : ''}${it.value}%`
          : fmtN(it.value);
    const unidade = def?.unit ?? it.unit;
    const variacao = it.variation === 'new' ? 'novo' : it.variation;
    if (it.place) {
      const p = it.place;
      return {
        id: it.id,
        posicao: it.position,
        nome: p.name,
        subtitulo: [p.cuisine?.[0] ? cuisineLabel(p.cuisine[0]) : null, p.neighborhood || null].filter(Boolean).join(' · '),
        place: p,
        valor,
        unidade,
        variacao,
      };
    }
    if (it.list) {
      const l = it.list;
      const n = l.placeIds.length;
      return {
        id: it.id,
        posicao: it.position,
        nome: l.title,
        subtitulo: [l.creator?.username ? `por @${l.creator.username}` : null, `${n} ${n === 1 ? 'lugar' : 'lugares'}`]
          .filter(Boolean)
          .join(' · '),
        fotoUrl: l.coverImage || l.coverPhotos?.[0],
        valor,
        unidade,
        variacao,
      };
    }
    const u = it.user!;
    return {
      id: it.id,
      posicao: it.position,
      nome: u.name,
      subtitulo: `@${u.username} · ${u.reviewCount} ${u.reviewCount === 1 ? 'avaliação' : 'avaliações'}`,
      fotoUrl: u.avatar || undefined,
      valor,
      unidade,
      variacao,
    };
  });
}
