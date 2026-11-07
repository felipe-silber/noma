import { Badge } from '@/types';

export const badges: Record<string, Badge> = {
  explorer: {
    id: 'explorer',
    label: 'Explorador',
    description: 'Visitou mais de 25 lugares diferentes.',
    icon: 'compass',
  },
  bar_critic: {
    id: 'bar_critic',
    label: 'Crítico de Bares',
    description: 'Avaliou mais de 15 bares.',
    icon: 'glass',
  },
  top_reviewer: {
    id: 'top_reviewer',
    label: 'Top Reviewer',
    description: 'Está entre os 100 maiores avaliadores.',
    icon: 'star',
  },
  early_adopter: {
    id: 'early_adopter',
    label: 'Membro Fundador',
    description: 'Está no noma desde o lançamento.',
    icon: 'seedling',
  },
  gourmet: {
    id: 'gourmet',
    label: 'Gourmet',
    description: 'Avaliou 10 restaurantes premiados.',
    icon: 'silverware',
  },
  night_owl: {
    id: 'night_owl',
    label: 'Coruja Noturna',
    description: 'Mais de 20 reviews após às 22h.',
    icon: 'moon',
  },
  globetrotter: {
    id: 'globetrotter',
    label: 'Viajante',
    description: 'Avaliou lugares em 5 cidades diferentes.',
    icon: 'globe',
  },
};

export const badgeList = Object.values(badges);
