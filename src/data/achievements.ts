import { Achievement, AchievementCategory } from '@/types';

/**
 * O catálogo de conquistas, espelho de `backend/src/achievements/achievement-catalog.ts`.
 *
 * É o que a tela mostra sem rede — sempre com progresso zerado. Com sessão,
 * os títulos, metas e o progresso real vêm da API; a ilustração de cada uma é
 * escolhida pelo `id` (ver `components/achievements/AchievementArt`).
 */
const CATALOG: [id: string, category: AchievementCategory, title: string, description: string, tiers: number[]][] = [
  ['first_bite', 'review', 'Primeira mordida', 'Publicou a primeira avaliação no noma. O começo de tudo.', [1]],
  ['critic', 'review', 'Crítico', 'Avaliações publicadas. Cada lugar ganha a sua opinião.', [5, 25, 50, 100]],
  ['photographer', 'review', 'Fotógrafo', 'Fotos publicadas nas avaliações. Quem vê, já sente o sabor.', [10, 50, 150, 400]],
  ['pioneer', 'review', 'Pioneiro', 'Foi a primeira pessoa a avaliar um lugar no noma.', [1, 5, 15, 30]],
  ['streak', 'review', 'Constância', 'Semanas seguidas com pelo menos uma avaliação.', [4, 12, 26, 52]],
  ['explorer', 'explore', 'Explorador', 'Lugares diferentes visitados e avaliados.', [10, 30, 75, 150]],
  ['traveler', 'explore', 'Viajante', 'Cidades diferentes com pelo menos uma avaliação.', [2, 5, 10, 20]],
  ['palate', 'explore', 'Paladar', 'Tipos de cozinha diferentes avaliados.', [3, 8, 15, 25]],
  ['regular', 'explore', 'Freguês', 'Visitas ao mesmo lugar. A casa já sabe o seu pedido.', [3, 5, 10, 20]],
  ['early_bird', 'occasion', 'Madrugador', 'Avaliações de cafés, padarias e brunches.', [3, 10, 25, 50]],
  ['bohemian', 'occasion', 'Boêmio', 'Noites em bares e coquetelarias.', [5, 20, 50, 100]],
  ['boteco', 'occasion', 'Boteco raiz', 'Botecos avaliados: chope gelado e petisco no balcão.', [3, 10, 25, 50]],
  ['sweet_tooth', 'occasion', 'Formiguinha', 'Sobremesas e docerias avaliadas.', [3, 10, 25, 50]],
  ['gourmet', 'occasion', 'Gourmet', 'Restaurantes de alta gastronomia e menus-degustação.', [1, 5, 10, 25]],
  ['influencer', 'social', 'Influente', 'Curtidas recebidas nas suas avaliações.', [25, 100, 500, 2000]],
  ['full_table', 'social', 'Mesa cheia', 'Visitas com amigos marcados na avaliação.', [3, 10, 25, 60]],
  ['curator', 'social', 'Curador', 'Listas públicas criadas para outras pessoas seguirem.', [1, 3, 10, 25]],
  ['veteran', 'time', 'Veterano', 'Anos de noma. Como um bom vinho, melhora com o tempo.', [1, 2, 3, 5]],
];

export const achievements: Achievement[] = CATALOG.map(([id, category, title, description, tiers]) => ({
  id,
  category,
  title,
  description,
  icon: id,
  tiers,
  targetProgress: tiers[tiers.length - 1],
  currentProgress: 0,
  isUnlocked: false,
}));
