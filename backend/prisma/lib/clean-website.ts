/**
 * Limpeza do site vindo do Overture.
 *
 * O importador pegava o primeiro link que não fosse rede social. O resultado
 * tinha domínio genérico de categoria (`pizzaria.com.br`), serviço que acabou
 * (Fotolog), diretório de terceiros (Parkopedia, TripAdvisor), encurtador sem
 * destino conhecido e links de cardápio com token de acesso na URL.
 *
 * Devolve o site limpo, `null` quando não presta, ou o mesmo valor quando já
 * está bom. `motivo` explica o descarte para a amostra.
 */
const DEAD = /(^|\.)(fotolog|orkut|myspace|geocities)\./i;
/*
 * Diretórios e páginas que não são o site do lugar. `sites.google.com` fica de
 * fora de propósito: é onde muito estabelecimento pequeno mantém o próprio site.
 * Encurtadores (bit.ly...) também ficam: o destino não dá para conferir daqui,
 * mas o apelido costuma ser o do próprio lugar, e descartar custaria dado bom.
 */
const DIRECTORY =
  /(^|\.)(parkopedia|tripadvisor|yelp|foursquare|guiamais|apontador|telelistas|kekanto|restaurantguru|waze|booking|airbnb)\.|^(plus|drive|maps|docs)\.google\.|^(maps\.app\.)?goo\.gl$/i;
/** Palavras de categoria: um domínio que é só isso não é de um lugar específico. */
const GENERIC_LABEL =
  /^(pizzaria|pizza|restaurante|restaurantes|bar|bares|lanchonete|lanches|padaria|cafe|cafeteria|churrascaria|hamburgueria|sushi|delivery|comida|sorveteria|boteco|cantina|doceria)$/i;
const TRACKING = /^(utm_.*|fbclid|gclid|igshid|igsh|mc_.*|_hsenc|_hsmi|ref|source|from|f|msa|access_token|token|auth|key|session)$/i;

export type WebsiteVerdict = { value: string | null; motivo?: string };

export function cleanWebsite(raw: string | null | undefined): WebsiteVerdict {
  const input = (raw ?? '').trim();
  if (!input) return { value: null, motivo: 'vazio' };

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
  } catch {
    return { value: null, motivo: 'url inválida' };
  }
  const host = url.hostname.replace(/^www\./i, '').toLowerCase();

  if (DEAD.test(host)) return { value: null, motivo: 'serviço que acabou' };
  if (DIRECTORY.test(host)) return { value: null, motivo: 'diretório de terceiros' };

  // Só o domínio registrado conta: `pizzaria.com.br` → `pizzaria`, mas
  // `lanches.breja.com.br` → `breja` (o subdomínio não torna genérico).
  const parts = host.split('.');
  const label = /\.(com|net|org|gov|edu)\.br$/.test(host) ? parts[parts.length - 3] : parts[parts.length - 2];
  const isRoot = url.pathname === '/' || url.pathname === '';
  if (GENERIC_LABEL.test(label) && isRoot) return { value: null, motivo: 'domínio genérico' };

  let changed = false;
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING.test(key)) {
      url.searchParams.delete(key);
      changed = true;
    }
  }
  if (url.hash) {
    url.hash = '';
    changed = true;
  }
  if (!changed) return { value: input, motivo: input !== (raw ?? '') ? 'espaços removidos' : undefined };
  const cleaned = url.toString().replace(/\?$/, '');
  return { value: cleaned, motivo: 'parâmetros removidos' };
}
