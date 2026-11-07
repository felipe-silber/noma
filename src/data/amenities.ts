import React from 'react';
import {
  AccessibleIcon,
  CalendarCheckIcon,
  CardIcon,
  DeliveryIcon,
  LeafIcon,
  MusicIcon,
  ParkingIcon,
  PawIcon,
  SnowflakeIcon,
  TicketIcon,
  UmbrellaIcon,
  WifiIcon,
} from '@/components/icons/Icons';
import { AmenityId, Place } from '@/types';

interface IconProps {
  size?: number;
  color?: string;
}

export interface Amenity {
  id: AmenityId;
  /** Texto do card na aba "Informações" e da opção na lista do filtro. */
  label: string;
  /** Versão curta, usada no resumo do filtro ("Aceita VR, Wi-Fi +2"). */
  short: string;
  icon: (props: IconProps) => React.ReactElement;
}

/**
 * Catálogo fechado de comodidades. A ordem daqui é a ordem em que os cards
 * aparecem na aba "Informações" e as opções aparecem no filtro do Explorar —
 * o array guardado no lugar não precisa estar ordenado.
 */
export const amenities: Amenity[] = [
  { id: 'vale_refeicao', short: 'Aceita VR', label: 'Aceita vale-refeição', icon: TicketIcon },
  { id: 'estacionamento', short: 'Estacionamento', label: 'Estacionamento no local', icon: ParkingIcon },
  { id: 'reservas', short: 'Reservas', label: 'Aceita reservas', icon: CalendarCheckIcon },
  { id: 'area_externa', short: 'Área externa', label: 'Área externa', icon: UmbrellaIcon },
  { id: 'pet_friendly', short: 'Pet friendly', label: 'Pet friendly', icon: PawIcon },
  { id: 'acessivel', short: 'Acessível', label: 'Acessível para cadeirantes', icon: AccessibleIcon },
  { id: 'wifi', short: 'Wi-Fi', label: 'Wi-Fi grátis', icon: WifiIcon },
  { id: 'ar_condicionado', short: 'Ar-condicionado', label: 'Ar-condicionado', icon: SnowflakeIcon },
  { id: 'vegetariano', short: 'Vegetariano', label: 'Opções vegetarianas', icon: LeafIcon },
  { id: 'musica_ao_vivo', short: 'Música ao vivo', label: 'Música ao vivo', icon: MusicIcon },
  { id: 'delivery', short: 'Delivery', label: 'Faz delivery', icon: DeliveryIcon },
  { id: 'cartao', short: 'Cartão', label: 'Aceita cartão', icon: CardIcon },
];

const byId = new Map(amenities.map((a) => [a.id, a]));

export function getAmenity(id: AmenityId): Amenity | undefined {
  return byId.get(id);
}

/** Resolve os ids do lugar para o catálogo, na ordem canônica e sem ids desconhecidos. */
export function resolveAmenities(ids: AmenityId[] | undefined): Amenity[] {
  if (!ids?.length) return [];
  const set = new Set(ids);
  return amenities.filter((a) => set.has(a.id));
}

/**
 * Comodidades do lugar. O backend agrega o que os usuários marcam nas reviews;
 * lugar sem nenhuma resposta ainda devolve lista vazia.
 */
export function placeAmenities(place: Pick<Place, 'amenities'>): AmenityId[] {
  return place.amenities ?? [];
}
