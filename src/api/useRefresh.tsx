/**
 * Puxar para atualizar, em todas as telas.
 *
 * O jeito antigo ligava `refreshing` e desligava na mesma linha, logo depois de
 * pedir os dados: `refetch()` não espera ninguém, então o ícone aparecia e sumia
 * num quadro, e parecia que arrastar não fazia nada. Aqui o indicador fica até
 * as buscas realmente terminarem, e por pelo menos `MIN_VISIBLE_MS`, para o
 * ícone ser visto mesmo quando a resposta é rápida.
 *
 *     const refresh = useRefresh([places, lists]);
 *     <ScrollView refreshControl={refresh.control}>
 *
 * Aceita qualquer coisa com `refetch` e `loading` (o retorno de `useApiData`).
 * Para algo que não é `useApiData` (ex.: recarregar o perfil), use `extra`.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshControl, type RefreshControlProps } from 'react-native';
import { colors } from '@/theme';

/** Tempo mínimo com o ícone na tela, para dar para ver. */
const MIN_VISIBLE_MS = 900;

export interface RefreshSource {
  refetch: () => void;
  loading: boolean;
}

export function useRefresh(
  sources: RefreshSource[],
  options: { extra?: () => Promise<unknown>; tintColor?: string } = {},
): {
  refreshing: boolean;
  onRefresh: () => void;
  control: React.ReactElement<RefreshControlProps>;
} {
  const { extra, tintColor = colors.brand } = options;
  const [pulled, setPulled] = useState(false);
  const [extraDone, setExtraDone] = useState(true);
  const startedAt = useRef(0);

  const busy = sources.some((s) => s.loading) || !extraDone;

  // Termina quando nada mais está carregando e o ícone já ficou tempo suficiente.
  // Se uma busca começa depois (o `loading` sobe), o efeito refaz e cancela o prazo.
  useEffect(() => {
    if (!pulled || busy) return;
    const wait = Math.max(0, MIN_VISIBLE_MS - (Date.now() - startedAt.current));
    const timer = setTimeout(() => setPulled(false), wait);
    return () => clearTimeout(timer);
  }, [pulled, busy]);

  const onRefresh = useCallback(() => {
    startedAt.current = Date.now();
    setPulled(true);
    if (extra) {
      setExtraDone(false);
      extra()
        .catch(() => undefined)
        .finally(() => setExtraDone(true));
    }
    sources.forEach((s) => s.refetch());
  }, [sources, extra]);

  const control = (
    <RefreshControl
      refreshing={pulled}
      onRefresh={onRefresh}
      tintColor={tintColor}
      colors={[colors.brand]}
    />
  );

  return { refreshing: pulled, onRefresh, control };
}
