import { useCallback, useEffect, useRef, useState } from 'react';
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
  /**
   * true quando a busca das dependências ATUAIS já terminou (com dado ou erro).
   *
   * Diferente de `initialLoading`: uma busca que espera outra (ex.: as listas
   * de um perfil, que só buscam quando o id do usuário chega) primeiro resolve
   * um placeholder vazio — `initialLoading` desliga ali, antes do dado de
   * verdade. `ready` volta a `false` assim que as dependências mudam, ainda no
   * mesmo render, e só liga quando a busca nova termina. É o que
   * `useScreenReady` usa para segurar a tela.
   */
  ready: boolean;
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
  const [settledFor, setSettledFor] = useState<unknown[] | null>(null);

  const refetch = useCallback(() => setNonce((n) => n + 1), []);

  // Dependências da última resposta BEM-SUCEDIDA. Se uma nova busca com as
  // mesmas dependências falha (rede instável ao voltar para a tela, por
  // exemplo), o dado que já está na tela é mantido em vez de ser trocado pelo
  // placeholder — senão uma tela de detalhe vira "não encontrada" por um
  // soluço de rede. Dependências diferentes (outro id) nunca reaproveitam.
  const lastOkDeps = useRef<unknown[] | null>(null);

  useEffect(() => {
    let active = true;
    const key = [nonce, ...deps];
    setLoading(true);
    fetcher()
      .then((result) => {
        if (!active) return;
        lastOkDeps.current = deps;
        setData(result);
        setUsingFallback(false);
        setError(null);
      })
      .catch((err: Error) => {
        if (!active) return;
        const sameAsLastOk = lastOkDeps.current !== null && sameKey(lastOkDeps.current, deps);
        if (!sameAsLastOk) {
          setData(placeholder);
          setUsingFallback(USE_MOCKS);
        }
        setError(err);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
        setSettled(true);
        setSettledFor(key);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce, ...deps]);

  const ready = !loading && settledFor !== null && sameKey(settledFor, [nonce, ...deps]);
  return { data, loading, initialLoading: !settled, ready, error, usingFallback, refetch };
}

function sameKey(a: unknown[], b: unknown[]): boolean {
  return a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
}

/** Prazo máximo do loader de tela: uma requisição travada não pode prender a tela. */
const SCREEN_READY_TIMEOUT_MS = 12000;

/**
 * A tela só aparece quando TODAS as suas partes chegaram.
 *
 *     const ready = useScreenReady(place, reviews, friends);
 *     if (!ready) return <ScreenLoader />;
 *
 * Depois que a tela apareceu uma vez, não volta para o loader: pull-to-refresh,
 * filtro ou a localização chegando depois atualizam os dados no lugar, sem a
 * tela piscar. Se alguma parte passar de 12 s, a tela abre assim mesmo com o
 * que tiver — cada seção já sabe mostrar seu estado vazio.
 */
export function useScreenReady(...states: { ready: boolean }[]): boolean {
  const allReady = states.every((s) => s.ready);
  const [latched, setLatched] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), SCREEN_READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, []);

  // Trava em `true` na primeira vez: depois disso, refetch não traz o loader de
  // volta. Atualizar o próprio estado durante a renderização é o padrão do
  // React para "lembrar algo de renders anteriores" — sem efeito, sem piscar.
  const open = allReady || timedOut;
  if (open && !latched) setLatched(true);

  return latched || open;
}

/** Versão "vazia" do fallback: listas viram [], o resto é mantido como está. */
function emptyLike<T>(value: T): T {
  return (Array.isArray(value) ? [] : value) as T;
}
