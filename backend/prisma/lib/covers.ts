import { PlaceCategory } from '@prisma/client';

/**
 * Nem o OSM nem o Overture trazem fotos utilizáveis. Enquanto não houver imagem
 * própria, usamos uma capa neutra por categoria (Unsplash), escolhida de forma
 * determinística para o mesmo lugar cair sempre na mesma foto.
 */
const COVERS: Record<PlaceCategory, string[]> = {
  restaurant: [
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200',
    'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1200',
    'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200',
  ],
  bar: [
    'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=1200',
    'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=1200',
  ],
  cafe: [
    'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=1200',
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200',
  ],
  bakery: ['https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200'],
  rooftop: ['https://images.unsplash.com/photo-1533777857889-4be7c70b33f7?w=1200'],
  wine_bar: ['https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=1200'],
  speakeasy: ['https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=1200'],
};

/**
 * Todas as capas neutras, numa lista só.
 *
 * Serve para o resto do sistema **reconhecer** essas URLs: uma foto de banco de
 * imagem não é foto daquele restaurante, então ela não pode contar como
 * cobertura fotográfica nem manter o lugar fora da fila de enriquecimento.
 */
export const STOCK_COVER_URLS: string[] = [
  ...new Set(Object.values(COVERS).flat()),
];

/** `true` quando a URL é uma das capas neutras, e não uma foto real do lugar. */
export function isStockCover(url?: string | null): boolean {
  return !!url && STOCK_COVER_URLS.includes(url);
}

export function coverFor(category: PlaceCategory, seed: number): string {
  const options = COVERS[category];
  return options[Math.abs(seed) % options.length];
}

/** Semente numérica estável a partir de um id textual (djb2). */
export function seedFrom(id: string): number {
  let h = 5381;
  for (let i = 0; i < id.length; i++) h = ((h << 5) + h + id.charCodeAt(i)) | 0;
  return h;
}
