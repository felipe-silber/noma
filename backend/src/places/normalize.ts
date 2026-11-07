/**
 * Normalização de nomes de lugares.
 *
 * A busca local precisa casar o que a pessoa digita com o que está no catálogo
 * sem exigir acento, maiúscula ou pontuação certa: "mani" tem que achar "Maní",
 * "tan tan" tem que achar "Tan Tan". Guardamos a forma normalizada numa coluna
 * (`Place.normalizedName`) para o banco poder indexar isso.
 */

/** Palavras que não distinguem um lugar do outro e só atrapalham o casamento. */
const NOISE_WORDS = new Set([
  'restaurante',
  'restaurant',
  'bar',
  'cafe',
  'bistro',
  'padaria',
  'lanchonete',
  'pizzaria',
  'o',
  'a',
  'os',
  'as',
  'de',
  'do',
  'da',
  'dos',
  'das',
  'e',
]);

/** Minúsculas, sem acento e sem pontuação; espaços colapsados. */
export function normalizeName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Formas alternativas de escrever o nome, para a busca encontrar o lugar por
 * qualquer uma delas. Sempre normalizadas e sem repetir o nome principal.
 *
 * Exemplo — "Maní": `['restaurante mani', 'mani']` já vem do nome; o que este
 * método acrescenta é a versão sem as palavras genéricas e a versão colada
 * ("tantan" para "Tan Tan"), que é como muita gente digita.
 */
export function buildAliases(name: string, extra: string[] = []): string[] {
  const normalized = normalizeName(name);
  const candidates = new Set<string>();

  const withoutNoise = normalized
    .split(' ')
    .filter((word) => !NOISE_WORDS.has(word))
    .join(' ');
  if (withoutNoise && withoutNoise !== normalized) candidates.add(withoutNoise);

  const glued = normalized.replace(/\s/g, '');
  if (glued && glued !== normalized) candidates.add(glued);

  for (const value of extra) {
    const alias = normalizeName(value);
    if (alias) candidates.add(alias);
  }

  candidates.delete(normalized);
  return [...candidates].filter((alias) => alias.length >= 2);
}
