import React, { createContext, useContext, useEffect, useState } from 'react';
import { placesService } from '@/api/services/placesService';
import type { Place } from '@/types';

type GooglePhoto = NonNullable<Place['googlePhoto']>;

/**
 * Se esta parte da árvore pode mostrar foto do Google.
 *
 * Padrão `true`: toda tela sem mapa pode. O Explorar envolve a si mesmo com
 * `allowed={false}`, porque o §14.2 dos Termos do Google Maps proíbe exibir
 * conteúdo da Places API junto de um mapa que não seja do Google — e o app usa
 * o mapa da Apple no iOS. O verificador de conformidade confere que a tela do
 * mapa continua com essa trava.
 */
const PolicyContext = createContext(true);

export function GooglePhotoPolicy({
  allowed,
  children,
}: {
  allowed: boolean;
  children: React.ReactNode;
}) {
  return <PolicyContext.Provider value={allowed}>{children}</PolicyContext.Provider>;
}

/*
 * Carregador em lote.
 *
 * Uma tela com 30 cards não pode fazer 30 pedidos. Cada card registra o seu
 * id; numa janela curta os ids se juntam e saem num pedido só. O resultado
 * fica em memória durante a sessão — `null` para "não tem foto", para não
 * perguntar de novo a cada vez que o card reaparece.
 *
 * Só memória, nunca disco: guardar foto do Google no aparelho seria cachear
 * conteúdo da Places API, o que os termos não permitem.
 */
const BATCH_WINDOW_MS = 40;
const BATCH_SIZE = 30;

const cache = new Map<string, GooglePhoto | null>();
const listeners = new Map<string, Set<() => void>>();
const queued = new Set<string>();
const inFlight = new Set<string>();
let timer: ReturnType<typeof setTimeout> | null = null;

function notify(id: string) {
  listeners.get(id)?.forEach((fn) => fn());
}

async function flush() {
  timer = null;
  const ids = [...queued];
  queued.clear();
  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const chunk = ids.slice(i, i + BATCH_SIZE);
    chunk.forEach((id) => inFlight.add(id));
    try {
      const result = await placesService.googlePhotos(chunk);
      for (const id of chunk) cache.set(id, result[id] ?? null);
    } catch {
      // Falhou a rede: fica sem foto nesta sessão. A marca d'água da noma é
      // o estado normal, não um erro a anunciar.
      for (const id of chunk) cache.set(id, null);
    } finally {
      chunk.forEach((id) => {
        inFlight.delete(id);
        notify(id);
      });
    }
  }
}

function request(id: string) {
  if (cache.has(id) || queued.has(id) || inFlight.has(id)) return;
  queued.add(id);
  if (!timer) timer = setTimeout(flush, BATCH_WINDOW_MS);
}

/**
 * A foto do Google deste lugar, se a tela permitir e ele não tiver foto
 * própria. `undefined` enquanto não há resposta ou quando não se aplica.
 */
export function useGooglePhoto(
  place: Pick<Place, 'id' | 'coverImage' | 'coverImageSource' | 'googlePhoto'> | undefined,
): GooglePhoto | undefined {
  const allowed = useContext(PolicyContext);
  const id = place?.id;
  // Foto própria sempre vence; e se o servidor já mandou a do Google, usa.
  const hasOwn = !!place?.coverImage && place.coverImageSource !== 'fallback';
  const wants = allowed && !!id && !hasOwn && !place?.googlePhoto;

  const [, force] = useState(0);
  useEffect(() => {
    if (!wants || !id) return;
    const fn = () => force((n) => n + 1);
    let set = listeners.get(id);
    if (!set) listeners.set(id, (set = new Set()));
    set.add(fn);
    request(id);
    return () => {
      set!.delete(fn);
    };
  }, [wants, id]);

  if (!allowed) return undefined;
  if (place?.googlePhoto) return place.googlePhoto;
  if (!wants || !id) return undefined;
  return cache.get(id) ?? undefined;
}
