import { CuisineType } from '@prisma/client';

/**
 * Cozinha inferida pelo NOME do lugar.
 *
 * O Overture classifica muito restaurante como `bar` (o nome tem "Bar", ou o
 * cadastro de origem é vago), e sem pista na categoria o importador não tinha
 * como saber que "Hyugo Sushi Bar" é japonês. O nome costuma dizer.
 *
 * Só entram palavras inequívocas: errar para o lado de não inferir é melhor
 * que rotular errado, porque sem pista o lugar cai em `contemporanea`, que é
 * neutra.
 */
const NAME_RULES: [RegExp, CuisineType][] = [
  [/\b(sushi|sashimi|temaki|izakaya|ramen|yakisoba|japon\w*|nikkei|teppan\w*|robata)\b/, CuisineType.japonesa],
  [/\b(pizza\w*|pizzeria|trattoria|cantina|osteria|italian\w*|pasta|massa\w*)\b/, CuisineType.italiana],
  [/\b(churrasc\w*|steak\s?house|parrilla|rodizio|feijoada)\b/, CuisineType.brasileira],
  [/\b(taqueria|taco\w*|mexican\w*|burrito\w*)\b/, CuisineType.mexicana],
  [/\b(bistro|brasserie|creperie|frances\w*)\b/, CuisineType.francesa],
  [/\b(peruan\w*|ceviche\w*)\b/, CuisineType.peruana],
  [/\b(arabe|libanes\w*|greg[oa]|turc[oa]|espanhol\w*|tapas|portugues\w*)\b/, CuisineType.mediterranea],
  [/\b(thai\w*|chin[eê]s\w*|coreano\w*|korean\w*|vietnam\w*|indian\w*|dim\s?sum)\b/, CuisineType.asiatica],
  [/\b(vegan\w*|vegetarian\w*)\b/, CuisineType.vegetariana],
  [/\b(cervejaria|choperia|chopp?\w*|brewery|brewing|craft\s?beer|beer|pub|brahma|skol|heineken)\b/, CuisineType.cervejaria],
  [/\b(coquetel\w*|cocktail\w*|speakeasy|drinks?)\b/, CuisineType.coqueteis],
  [/\b(vinho\w*|enoteca|wine)\b/, CuisineType.vinhos],
];

/** Minúsculo, sem acento e sem pontuação, para casar as regras acima. */
function fold(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function cuisinesFromName(name: string): CuisineType[] {
  const folded = fold(name);
  return [...new Set(NAME_RULES.filter(([re]) => re.test(folded)).map(([, c]) => c))];
}
