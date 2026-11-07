import { PlaceList } from '@/types';
import { getPlaceById } from './places';

export const lists: PlaceList[] = [
  {
    id: 'l_001',
    userId: 'u_001',
    title: 'Jantar a dois',
    description: 'Lugares com luz baixa e cozinha caprichada para uma noite especial.',
    placeIds: ['p_001', 'p_004', 'p_010', 'p_011'],
    rankedPlaces: ['p_001', 'p_004', 'p_010', 'p_011'],
    isPublic: true,
    createdAt: '2026-04-10',
    updatedAt: '2026-05-12',
  },
  {
    id: 'l_002',
    userId: 'u_001',
    title: 'Drinks com a turma',
    description: 'Bares para começar ou terminar a noite.',
    placeIds: ['p_003', 'p_005', 'p_007'],
    rankedPlaces: ['p_003', 'p_005', 'p_007'],
    isPublic: true,
    createdAt: '2026-03-22',
    updatedAt: '2026-05-01',
  },
  {
    id: 'l_003',
    userId: 'u_001',
    title: 'Quero levar meus pais',
    description: undefined,
    placeIds: ['p_002', 'p_008'],
    rankedPlaces: ['p_002', 'p_008'],
    isPublic: false,
    createdAt: '2026-02-15',
    updatedAt: '2026-02-15',
  },
];

export function getListById(id: string): PlaceList | undefined {
  return lists.find((l) => l.id === id);
}

export function getListsByUser(userId: string): PlaceList[] {
  return lists.filter((l) => l.userId === userId);
}

export function listCoverImage(list: PlaceList): string | undefined {
  if (list.coverImage) return list.coverImage;
  const first = list.placeIds.map(getPlaceById).find(Boolean);
  return first?.coverImage;
}
