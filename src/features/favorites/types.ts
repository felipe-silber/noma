export { FAVORITES_MAX } from '@/api/services/favoritesService';
export type { CandidateTab, FavoriteCandidate } from '@/api/services/favoritesService';

/**
 * O coração na página do lugar (`HeartButton`) está implementado, mas DESLIGADO:
 * a decisão de produto vigente é favoritar só pela seção do perfil. Para ligar,
 * troque para `true` e monte o `HeartButton` na barra fixa de `app/place/[id].tsx`
 * (o texto de "Como adicionar" já muda sozinho).
 */
export const HEART_ON_PLACE_PAGE = false;
