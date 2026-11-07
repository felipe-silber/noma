import { useEffect, useState } from 'react';
import { API_BASE_URL } from './config';

/**
 * Estado de alcance da API.
 *
 * O cliente HTTP marca aqui todo sucesso e toda falha de rede, para o app poder
 * avisar "não estou falando com a API" em vez de deixar as telas parecerem
 * vazias — que é o sintoma mais confuso quando a `EXPO_PUBLIC_API_URL` está
 * errada (ex.: `localhost` num celular físico).
 */
type Reachable = boolean | null;

let reachable: Reachable = null;
const listeners = new Set<(value: Reachable) => void>();

export function setApiReachable(value: boolean): void {
  if (reachable === value) return;
  reachable = value;
  listeners.forEach((listener) => listener(value));
}

export function getApiReachable(): Reachable {
  return reachable;
}

/** Faz um GET leve numa rota pública só para checar a conexão. */
export async function pingApi(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/places?limit=1`);
    setApiReachable(response.ok);
    return response.ok;
  } catch {
    setApiReachable(false);
    return false;
  }
}

/** `null` enquanto nenhuma requisição aconteceu; depois true/false. */
export function useApiReachable(): Reachable {
  const [value, setValue] = useState<Reachable>(reachable);
  useEffect(() => {
    listeners.add(setValue);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return value;
}
