import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Crypto from 'expo-crypto';
import { Place } from '@/types';
import { placesService } from './services/placesService';
import type { ExternalSuggestion } from './services/placesService';

/**
 * Busca de lugares para as telas: catálogo da noma primeiro, Google só quando
 * a pessoa pede.
 *
 * O que este hook protege é a conta do fim do mês. Digitar não chama o Google:
 * cada tecla consulta só o banco da noma, que é de graça. O Google entra
 * quando alguém toca em "Ver mais lugares" — e aí ainda com debounce, mínimo
 * de três caracteres, cancelamento da chamada anterior e um session token que
 * faz o Google cobrar a sessão inteira de digitação como uma busca só.
 */

/** Busca local é barata, mas o teclado é rápido: vale um debounce curto. */
const LOCAL_DEBOUNCE_MS = 250;
/** Busca externa custa dinheiro: debounce longo. */
const EXTERNAL_DEBOUNCE_MS = 400;
/** Abaixo disso o Google não é consultado, nem com o fallback ligado. */
const MIN_EXTERNAL_CHARS = 3;
/** Busca local a partir de duas letras — menos que isso é ruído. */
const MIN_LOCAL_CHARS = 2;

export interface PlaceSearchState {
  /** Resultados do catálogo da noma. */
  places: Place[];
  loading: boolean;
  /** `true` quando o catálogo trouxe pouco e vale oferecer o Google. */
  suggestExternal: boolean;
  /** `false` quando o backend está sem chave do Google. */
  externalAvailable: boolean;

  /** Candidatos do Google — vazio enquanto ninguém pedir. */
  external: ExternalSuggestion[];
  externalLoading: boolean;
  /** `true` depois que a pessoa tocou em "Ver mais lugares". */
  externalRequested: boolean;
  requestExternal: () => void;

  /**
   * Escolhe um candidato do Google: cria (ou reaproveita) o lugar na noma e
   * devolve o `Place`. Encerra a sessão de autocomplete.
   */
  selectExternal: (suggestion: ExternalSuggestion) => Promise<Place | null>;
  /** `externalId` sendo resolvido no momento, para o spinner da linha. */
  resolvingId: string | null;
}

export function usePlaceSearch(
  query: string,
  options: { latitude?: number; longitude?: number; limit?: number } = {},
): PlaceSearchState {
  const { latitude, longitude, limit } = options;

  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [suggestExternal, setSuggestExternal] = useState(false);
  const [externalAvailable, setExternalAvailable] = useState(false);

  const [external, setExternal] = useState<ExternalSuggestion[]>([]);
  const [externalLoading, setExternalLoading] = useState(false);
  const [externalRequested, setExternalRequested] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  /*
   * Session token da Places API. Vale para toda a digitação até a escolha de
   * um lugar — é o que transforma "T", "Ta", "Tan"… numa cobrança só. Depois
   * da escolha a sessão morre e a próxima busca começa com um token novo.
   */
  const sessionToken = useRef<string>(Crypto.randomUUID());
  const newSession = useCallback(() => {
    sessionToken.current = Crypto.randomUUID();
  }, []);

  const trimmed = query.trim();

  // --------------------------------------------------------------------------
  // Busca local — a cada tecla, sem custo
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (trimmed.length < MIN_LOCAL_CHARS) {
      setPlaces([]);
      setSuggestExternal(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      placesService
        .discover(trimmed, { latitude, longitude, limit }, controller.signal)
        .then((result) => {
          setPlaces(result.data);
          setSuggestExternal(!result.hasEnoughLocalResults);
          setExternalAvailable(result.externalSearchAvailable);
        })
        .catch(() => {
          // Uma busca cancelada não é erro; uma que falhou mostra vazio e o
          // empty state da tela explica o resto.
          if (!controller.signal.aborted) setPlaces([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, LOCAL_DEBOUNCE_MS);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [trimmed, latitude, longitude, limit]);

  // --------------------------------------------------------------------------
  // Busca externa — só depois do pedido explícito
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (!externalRequested) return;
    if (trimmed.length < MIN_EXTERNAL_CHARS) {
      setExternal([]);
      setExternalLoading(false);
      return;
    }

    setExternalLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      placesService
        .externalAutocomplete(
          trimmed,
          sessionToken.current,
          { latitude, longitude },
          controller.signal,
        )
        .then((result) => setExternal(result))
        .catch(() => {
          if (!controller.signal.aborted) setExternal([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setExternalLoading(false);
        });
    }, EXTERNAL_DEBOUNCE_MS);

    // Cancela a chamada anterior: quem digitou "Mani" não precisa da resposta
    // de "Man" chegando depois e sobrescrevendo a lista.
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [externalRequested, trimmed, latitude, longitude]);

  // Trocar o termo fecha o modo externo: o Google volta a ser uma escolha, não
  // um estado em que a tela fica presa consumindo API a cada letra nova.
  const lastTerm = useRef(trimmed);
  useEffect(() => {
    if (lastTerm.current === trimmed) return;
    const grew = trimmed.startsWith(lastTerm.current) || lastTerm.current.startsWith(trimmed);
    lastTerm.current = trimmed;
    // Continuar digitando a mesma palavra mantém a sessão; recomeçar do zero não.
    if (!grew) {
      setExternalRequested(false);
      setExternal([]);
      newSession();
    }
  }, [trimmed, newSession]);

  const requestExternal = useCallback(() => setExternalRequested(true), []);

  const selectExternal = useCallback(
    async (suggestion: ExternalSuggestion): Promise<Place | null> => {
      setResolvingId(suggestion.externalId);
      try {
        const place = await placesService.resolveExternal(
          suggestion.externalId,
          sessionToken.current,
        );
        // A escolha encerra a sessão de autocomplete do Google.
        newSession();
        setExternalRequested(false);
        setExternal([]);
        return place;
      } catch {
        return null;
      } finally {
        setResolvingId(null);
      }
    },
    [newSession],
  );

  return useMemo(
    () => ({
      places,
      loading,
      suggestExternal,
      externalAvailable,
      external,
      externalLoading,
      externalRequested,
      requestExternal,
      selectExternal,
      resolvingId,
    }),
    [
      places,
      loading,
      suggestExternal,
      externalAvailable,
      external,
      externalLoading,
      externalRequested,
      requestExternal,
      selectExternal,
      resolvingId,
    ],
  );
}
