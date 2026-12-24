/**
 * Nomes que não são lugar de comer ou beber.
 *
 * O Overture classifica como "food_and_drink" coisas como "Garga - Apartamentos",
 * um condomínio, um colégio, um hotel, um supermercado de bairro ou um buffet de
 * festa. A regra é propositalmente estreita e protetora: só descarta quando o
 * nome tem uma palavra claramente de outro ramo E nenhuma palavra de comida ou
 * bebida. "Café Hotel", "Bar do Hotel" e "Academia do Pão" ficam.
 *
 * Fora de propósito: "oficina" (Oficina do Sabor é restaurante), "mercado" sozinho
 * (Mercado da Carne, El Mercado Ibérico), "loja de" (loja de fábrica de doces),
 * "clínica" e "escritório" (cafés dentro de prédios). Na dúvida o lugar fica:
 * esconder um lugar real é pior do que mostrar um que não é.
 */

/** Ramos que não são de comer/beber. */
const OTHER_BUSINESS =
  /(apartamento|condom[ií]nio|residencial|escola|col[eé]gio|creche|igreja|par[oó]quia|associa[cç][aã]o|sindicato|cooperativa|faculdade|universidade|hotel|pousada|hostel|imobili[aá]ria|advocacia|contabilidade|cart[oó]rio|supermercado|mini ?mercado|dep[oó]sito|auto ?pe[cç]as|consult[oó]rio)/i;

/** Qualquer pista de comida ou bebida protege o nome. Substring de propósito. */
const FOOD_HINT =
  /(bar|restaurante|lanchonete|padaria|panificadora|caf[eé]|pizz|cantina|refeit[oó]rio|bistr[oô]|churrasc|sorvet|confeit|doceria|hamburg|burger|boteco|botequim|pastel|emp[oó]rio|espet|cervej|chop|trattoria|lanches|a[cç]a[ií]|sushi|temaki|grill|cozinha|food|gastro|pub|brasserie|bakery|coffee|padoca|p[aã]o|bolos|doces|sandu[ií]che|taberna|cacha[cç]a|vinho|wine|adega|bebidas)/i;

/** Buffet de festa e salão de eventos (self-service como "Restaurante e Buffet" fica). */
const EVENT_SERVICE = /\b(buffet|buffets|sal[aã]o de festas|espa[cç]o (de )?(eventos|festas)|cerimonial)\b/i;
const EVENT_KEEP =
  /(restaurante|pizz|churrasc|rod[ií]zio|lanchonete|bar\b|rotisser|cantina|patisser|caf[eé]|padaria|gastronomia|salgados|churros|delivery|crep)/i;

/**
 * Distribuidora e atacado: vendem para quem vende, não para quem come. "Fábrica de"
 * e "indústria" ficam de fora de propósito: Fábrica de Bolo Vó Alzira é loja de bolo.
 */
const DISTRIBUTOR = /\b(distribuidora|atacadista|atacado|congelados|revenda)\b/i;

/**
 * Redes de supermercado. O Overture as classifica como "restaurant" (St Marche
 * vem como restaurante comum), então nenhuma categoria as separa: só o nome.
 * Casa só quando o nome COMEÇA pela rede, e a pista de comida ainda protege
 * ("Café Pão de Açúcar", "Açaí Zona Sul" ficam). Lista curta e de redes
 * grandes, de propósito: nome genérico de mercado de bairro não entra aqui.
 */
const SUPERMARKET_CHAIN =
  /^\s*(st\.?\s?marche|p[aã]o de a[cç][uú]car|carrefour|assa[ií]|atacad[aã]o|hirota|oba hortifruti|zona sul|sonda|casa santa luzia|big bompre[cç]o|mambo|makro|sam'?s club|extra (hiper|super|mercado)|dia (supermercado|%|mercado)|hortifruti|hiper ?mercado|atacarejo)\b/i;

/** Lugar de comer dentro de uma loja de rede: "Pão de Açúcar Café". */
const CHAIN_FOOD_VENUE = /(caf[eé]|restaurante|\bbar\b|lanchonete|padaria|pizz|sushi|burger|a[cç]a[ií]|sorvet|doceria|confeit)/i;

/** Distribuidora que também é lugar de comer ("Congelados e Galeteria"). */
const DISTRIBUTOR_KEEP = /(restaurante|galeteria|lanchonete|bar\b|caf[eé]|pizz|churrasc|rotisser)/i;

/** `true` quando o nome indica claramente que não é um lugar de comer ou beber. */
export function looksNotFood(name: string): boolean {
  if (DISTRIBUTOR.test(name) && !DISTRIBUTOR_KEEP.test(name)) return true;
  // A rede no começo do nome basta; só "<rede> Café", "<rede> Restaurante" etc.
  // (um lugar de comer dentro da loja) escapa. FOOD_HINT não serve aqui: "pão"
  // e "food" aparecem no próprio nome das redes ("Pão de Açúcar").
  if (SUPERMARKET_CHAIN.test(name) && !CHAIN_FOOD_VENUE.test(name)) return true;
  if (EVENT_SERVICE.test(name) && !EVENT_KEEP.test(name)) return true;
  return OTHER_BUSINESS.test(name) && !FOOD_HINT.test(name);
}
