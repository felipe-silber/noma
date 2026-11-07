import Constants from 'expo-constants';
import { Platform } from 'react-native';

const DEFAULT_PORT = 3333;
const DEFAULT_PATH = '/api';

/**
 * Host que está servindo o Metro (ex.: "10.0.0.20:8081" quando você abre o app
 * no celular). É a mesma máquina que roda o backend em desenvolvimento, então
 * serve para descobrir o IP certo sem ninguém precisar editar o .env.
 */
function metroHost(): string | undefined {
  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as unknown as { expoGoConfig?: { debuggerHost?: string } }).expoGoConfig
      ?.debuggerHost;
  const host = hostUri?.split('://').pop()?.split(':')[0];
  if (!host || host === 'localhost' || host === '127.0.0.1') return undefined;
  return host;
}

function isLoopback(url: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1)\b/.test(url);
}

/**
 * URL base da API noma.
 *
 * Ordem de resolução:
 *  1. `EXPO_PUBLIC_API_URL`, quando aponta para um host de verdade (produção,
 *     túnel, IP fixo) — sempre vence.
 *  2. Se ela aponta para `localhost` (ou não existe) e o app está rodando num
 *     dispositivo/emulador, troca o host pelo IP que serve o Metro. Isso evita
 *     o erro clássico de "sem conexão" no celular físico, onde `localhost` é o
 *     próprio aparelho.
 *  3. Fallbacks por plataforma (10.0.2.2 no emulador Android).
 */
function resolveBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, '');

  if (fromEnv && !isLoopback(fromEnv)) return fromEnv;

  // Preserva a porta e o caminho que estiverem configurados, trocando só o host.
  const port = fromEnv?.match(/:(\d+)/)?.[1] ?? String(DEFAULT_PORT);
  const path = fromEnv?.replace(/^https?:\/\/[^/]+/, '') || DEFAULT_PATH;

  // O emulador Android enxerga a máquina host como 10.0.2.2.
  const host = metroHost() ?? (Platform.OS === 'android' ? '10.0.2.2' : undefined);
  if (host) return `http://${host}:${port}${path}`;

  return fromEnv ?? `http://localhost:${port}${path}`;
}

export const API_BASE_URL = resolveBaseUrl();

if (__DEV__) {
  // eslint-disable-next-line no-console
  console.log(`[noma] API: ${API_BASE_URL}`);
}

/** Tempo máximo (ms) de espera por uma resposta. */
export const API_TIMEOUT = 10000;

/**
 * Dados mockados.
 *
 * Com o backend integrado o app usa só dados reais: quando uma requisição
 * falha, as telas mostram o estado vazio em vez de conteúdo fictício. Defina
 * `EXPO_PUBLIC_USE_MOCKS=true` no .env para voltar a usar os mocks (útil para
 * mexer na UI sem subir a API).
 */
export const USE_MOCKS = process.env.EXPO_PUBLIC_USE_MOCKS === 'true';
