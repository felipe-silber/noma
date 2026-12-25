// Os stories são desenhados num quadro fixo de 1080 × 1920 (formato do Instagram Stories).
// TODOS os números dos templates estão nessa unidade: não use dp/Dimensions aqui.
export const STORY_W = 1080;
export const STORY_H = 1920;

export const C = {
  brand: '#5d1223',
  ink: '#2a0a12',
  inkMuted: '#7a5a60',
  cream: '#FBF8F5',
  sand: '#F7F0EA',
  white: '#FFFFFF',
  starOffOnDark: 'rgba(255,255,255,0.28)',
  starOffOnLight: '#E6D9D3',
} as const;

// Distância segura do Instagram: a barra de resposta ocupa ~250px na base.
// O rodapé "Avaliado no [logo]" fica a 150px da base, acima dela.
export const FOOTER_BOTTOM = 150;

export type StoryLayoutKey =
  | 'review-photo'
  | 'review-minimo'
  | 'review-destaque'
  | 'review-lugar'
  | 'list-ranking'
  | 'list-capa';

/**
 * Quais visuais aparecem no seletor da sheet, na ordem em que aparecem.
 * Padrão = as 3 opções definidas para o lançamento: Mínimo, Só o lugar e Lista ranqueada.
 * Os outros 3 templates (Com foto, Em destaque, Lista com capa) já estão implementados:
 * para exibi-los (como no canvas), basta acrescentar a chave aqui. Nada mais muda.
 * Ordem do canvas completo: ['review-photo', 'review-minimo', 'review-destaque', 'review-lugar']
 * e ['list-ranking', 'list-capa'].
 */
export const ENABLED_STORY_LAYOUTS: StoryLayoutKey[] = ['review-minimo', 'review-lugar', 'list-ranking'];
