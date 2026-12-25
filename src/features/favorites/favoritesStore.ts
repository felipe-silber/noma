import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { favoritesService, FAVORITES_MAX } from '@/api/services/favoritesService';
import { registerPlaces } from '@/data/runtime';
import { useApp } from '@/store/AppContext';
import type { Place } from '@/types';

/**
 * Favoritos do usuário logado, na ordem do perfil (o 1º é o destaque).
 *
 * Store mínima, sem dependências, com atualização otimista: a tela muda na hora
 * e, se o servidor recusar, volta ao que estava (o erro sobe para a tela mostrar).
 *
 * Guarda de quem é: ao trocar de conta a lista antiga não aparece nem por um
 * quadro (`userId`), e cada mutação já usa a sessão atual, sem reaproveitar
 * estado de outra pessoa.
 */
type State = { userId: string | null; items: Place[]; loaded: boolean };

let state: State = { userId: null, items: [], loaded: false };
let loading: string | null = null;
const subs = new Set<() => void>();

const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  subs.forEach((fn) => fn());
};
const subscribe = (fn: () => void) => {
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
};

async function load(userId: string) {
  if (loading === userId) return;
  loading = userId;
  try {
    const items = await favoritesService.list();
    registerPlaces(items);
    // Só aplica se ainda é a mesma conta (o login pode ter mudado no meio).
    if (state.userId === userId) set({ items, loaded: true });
  } catch {
    if (state.userId === userId) set({ loaded: true });
  } finally {
    loading = null;
  }
}

/** Roda a mudança otimista; se o servidor falhar, volta ao estado anterior. */
async function optimistic(userId: string, next: Place[], call: () => Promise<Place[] | unknown>) {
  const previous = state.items;
  set({ items: next });
  try {
    const result = await call();
    if (Array.isArray(result) && state.userId === userId) {
      registerPlaces(result as Place[]);
      set({ items: result as Place[] });
    }
  } catch (error) {
    if (state.userId === userId) set({ items: previous });
    throw error;
  }
}

export function useFavorites() {
  const { user, syncFavorites } = useApp();
  const userId = user.id || null;
  const s = useSyncExternalStore(subscribe, () => state);

  // Conta nova (ou primeira vez): zera e carrega.
  useEffect(() => {
    if (!userId) return;
    if (state.userId !== userId) set({ userId, items: [], loaded: false });
    if (!state.loaded) void load(userId);
  }, [userId]);

  const mine = s.userId === userId;
  const items = mine ? s.items : [];
  const loaded = mine && s.loaded;

  // O resto do app (hint "salvo em Favoritos", etc.) lê `user.favoritePlaces`.
  useEffect(() => {
    if (loaded) syncFavorites(items.map((p) => p.id));
  }, [loaded, items, syncFavorites]);

  const add = useCallback(
    (places: Place[]) => {
      if (!userId) return Promise.resolve();
      const fresh = places.filter((p) => !state.items.some((i) => i.id === p.id));
      return optimistic(userId, [...state.items, ...fresh], () => favoritesService.addMany(places.map((p) => p.id)));
    },
    [userId],
  );

  const remove = useCallback(
    (placeId: string) => {
      if (!userId) return Promise.resolve();
      return optimistic(
        userId,
        state.items.filter((p) => p.id !== placeId),
        () => favoritesService.remove(placeId),
      );
    },
    [userId],
  );

  /** Seta "mover para cima": troca o item com o anterior. */
  const moveUp = useCallback(
    (index: number) => {
      if (!userId || index <= 0 || index >= state.items.length) return Promise.resolve();
      const next = state.items.slice();
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return optimistic(userId, next, () => favoritesService.reorder(next.map((p) => p.id)));
    },
    [userId],
  );

  /** Busca de novo no servidor (puxar para atualizar). */
  const reload = useCallback(async () => {
    if (userId) await load(userId);
  }, [userId]);

  return {
    items,
    loaded,
    reload,
    count: items.length,
    remaining: FAVORITES_MAX - items.length,
    isFull: items.length >= FAVORITES_MAX,
    isFavorite: (placeId: string) => items.some((p) => p.id === placeId),
    add,
    remove,
    moveUp,
  };
}
