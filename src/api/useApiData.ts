import { useCallback, useEffect, useState } from 'react';
import { USE_MOCKS } from './config';

interface ApiDataState<T> {
  data: T;
  loading: boolean;
  /**
   * true só até a primeira resposta. Refetch e mudança de dependência (ex.: a
   * localização chegando depois) não voltam a ligar — é o que as telas usam
   * para o loader de tela inteira, sem piscar no meio do uso.
   */
  initialLoading: boolean;
  error: Error | null;
  /** true quando o valor exibido veio do fallback mockado */
  usingFallback: boolean;
  refetch: () => void;
}

/**
 * Busca dados do backend.
 *
 * Com `EXPO_PUBLIC_USE_MOCKS=true`, uma falha cai no fallback mockado (bom para
 * desenvolver a UI sem a API). Com os mocks desligados — o padrão — listas
 * ficam vazias e as telas mostram seus empty states, para nunca exibir conteúdo
 * fictício como se fosse real.
 */
export function useApiData<T>(
  fetcher: () => Promise<T>,
  fallback: T,
  deps: unknown[] = [],
): ApiDataState<T> {
  // Sem mocks, uma lista começa (e permanece, em caso de erro) vazia.
  const placeholder = USE_MOCKS ? fallback : emptyLike(fallback);
  const [data, setData] = useState<T>(placeholder);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [usingFallback, setUsingFallback] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [settled, setSettled] = useState(false);

  const refetch = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetcher()
      .then((result) => {
        if (!active) return;
        setData(result);
        setUsingFallback(false);
        setError(null);
      })
      .catch((err: Error) => {
        if (!active) return;
        setData(placeholder);
        setUsingFallback(USE_MOCKS);
        setError(err);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
        setSettled(true);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce, ...deps]);

  return { data, loading, initialLoading: !settled, error, usingFallback, refetch };
}

/** Versão "vazia" do fallback: listas viram [], o resto é mantido como está. */
function emptyLike<T>(value: T): T {
  return (Array.isArray(value) ? [] : value) as T;
}
