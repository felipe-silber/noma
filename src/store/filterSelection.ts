import { useCallback, useSyncExternalStore } from 'react';

/**
 * Seleção compartilhada entre uma tela de filtro e a página de opções que ela
 * abre (`app/filter-options.tsx`).
 *
 * O expo-router não devolve valor ao voltar de uma rota, então a tela que abre
 * o seletor guarda a seleção aqui sob uma chave própria (ex.: `explore:amenities`),
 * o seletor grava por cima quando o usuário toca em "Salvar" e a tela de origem
 * re-renderiza pela inscrição. O estado vive só em memória: sair do app zera.
 */

const values = new Map<string, string[]>();
const listeners = new Map<string, Set<() => void>>();

const EMPTY: string[] = [];

function emit(key: string): void {
  listeners.get(key)?.forEach((fn) => fn());
}

export function getSelection(key: string): string[] {
  return values.get(key) ?? EMPTY;
}

export function setSelection(key: string, next: string[]): void {
  // Mantém a mesma referência quando nada mudou, para não acordar o
  // useSyncExternalStore à toa.
  const current = getSelection(key);
  if (current.length === next.length && current.every((v, i) => v === next[i])) return;
  values.set(key, next);
  emit(key);
}

export function clearSelection(key: string): void {
  setSelection(key, EMPTY);
}

function subscribe(key: string, onChange: () => void): () => void {
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(onChange);
  return () => {
    set?.delete(onChange);
  };
}

/** Lê (e escreve) a seleção de uma chave, re-renderizando quando ela muda. */
export function useSelection(key: string): [string[], (next: string[]) => void] {
  const value = useSyncExternalStore(
    useCallback((onChange: () => void) => subscribe(key, onChange), [key]),
    useCallback(() => getSelection(key), [key]),
  );
  const set = useCallback((next: string[]) => setSelection(key, next), [key]);
  return [value, set];
}
