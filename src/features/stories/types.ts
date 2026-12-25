import type { PlaceCategory } from '@/types';

/**
 * Dados que cada template de story precisa. Vêm do que o app já tem na tela de
 * origem (veja `builders.ts`).
 *
 * Foto é opcional de ponta a ponta: a maioria dos lugares ainda não tem foto
 * própria. Sem foto, os templates desenham a arte da marca (`PlaceArt`), nunca um
 * retângulo vazio.
 */
export type StoryReview = {
  kind: 'review';
  placeName: string;
  category: PlaceCategory;
  overall: number; // 0–5, uma casa decimal (4.5)
  excerpt: string; // trecho curto; o template corta em 3 linhas. Vazio = sem trecho
  /** Foto de fundo: a da avaliação; se não houver, a capa própria do lugar. */
  photoUri?: string | null;
  /** Foto do lugar ("Em destaque" e "Só o lugar"): a capa própria; se não houver, a da avaliação. */
  placePhotoUri?: string | null;
  cuisine?: string;
  neighborhood?: string;
  author: { username: string; avatarUri?: string | null };
  dateLabel: string; // "12 mar 2026"
  withLabel?: string; // "Ana e Bruno" (layout "Em destaque")
  food: number;
  service: number;
  ambience: number; // só o layout "Com foto"
};

export type StoryList = {
  kind: 'list';
  title: string;
  description?: string;
  author: { username: string };
  places: {
    name: string;
    category: PlaceCategory;
    cuisine: string;
    neighborhood: string;
    rating: number;
    photoUri?: string | null;
  }[];
  ranked: boolean;
  /** Capa escolhida da lista; sem ela o layout "Capa" usa a capa padrão. */
  coverUri?: string | null;
};
