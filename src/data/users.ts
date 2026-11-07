import { User } from '@/types';
import { USE_MOCKS } from '@/api/config';
import { runtimeFriends, runtimeUser } from './runtime';

export const currentUser: User = {
  id: 'u_001',
  username: 'felipe',
  name: 'Felipe Silber',
  email: 'felipe@noma.app',
  bio: 'Em busca do próximo prato memorável.',
  avatar: 'https://i.pravatar.cc/240?img=12',
  followers: 184,
  following: 96,
  reviewCount: 47,
  placesVisited: 62,
  city: 'São Paulo',
  badges: ['explorer', 'gourmet', 'early_adopter'],
  favoriteCuisines: ['contemporanea', 'brasileira', 'japonesa'],
  favoritePlaces: ['p_001', 'p_003', 'p_012', 'p_010'],
  averageRating: 4.5,
  joinedAt: '2025-03-12',
};

export const users: User[] = [
  currentUser,
  {
    id: 'u_002',
    username: 'mariana.t',
    name: 'Mariana Toledo',
    email: 'mariana@noma.app',
    bio: 'Vinhos, queijos e luz baixa.',
    avatar: 'https://i.pravatar.cc/240?img=47',
    followers: 412,
    following: 188,
    reviewCount: 92,
  placesVisited: 110,
    city: 'São Paulo',
    badges: ['top_reviewer', 'bar_critic', 'night_owl'],
    favoriteCuisines: ['vinhos', 'francesa', 'contemporanea'],
    favoritePlaces: ['p_004', 'p_001'],
    averageRating: 4.6,
    joinedAt: '2024-11-04',
  },
  {
    id: 'u_003',
    username: 'rafa.cozinha',
    name: 'Rafael Couto',
    email: 'rafael@noma.app',
    bio: 'Chef de fim de semana.',
    avatar: 'https://i.pravatar.cc/240?img=33',
    followers: 280,
    following: 102,
    reviewCount: 58,
  placesVisited: 71,
    city: 'São Paulo',
    badges: ['gourmet', 'explorer'],
    favoriteCuisines: ['brasileira', 'asiatica', 'contemporanea'],
    favoritePlaces: ['p_002', 'p_012'],
    averageRating: 4.4,
    joinedAt: '2025-01-22',
  },
  {
    id: 'u_004',
    username: 'bia.bar',
    name: 'Beatriz Lara',
    email: 'beatriz@noma.app',
    bio: 'Cocktails, sempre.',
    avatar: 'https://i.pravatar.cc/240?img=23',
    followers: 156,
    following: 84,
    reviewCount: 34,
  placesVisited: 40,
    city: 'São Paulo',
    badges: ['bar_critic', 'night_owl'],
    favoriteCuisines: ['coqueteis', 'vinhos'],
    favoritePlaces: ['p_003', 'p_005'],
    averageRating: 4.3,
    joinedAt: '2025-05-10',
  },
  {
    id: 'u_005',
    username: 'ju.eats',
    name: 'Juliana Andrade',
    email: 'juliana@noma.app',
    bio: 'Curadora de cantinhos.',
    avatar: 'https://i.pravatar.cc/240?img=44',
    followers: 320,
    following: 140,
    reviewCount: 71,
  placesVisited: 88,
    city: 'Rio de Janeiro',
    badges: ['explorer', 'globetrotter'],
    favoriteCuisines: ['mediterranea', 'peruana', 'brasileira'],
    favoritePlaces: ['p_010', 'p_008'],
    averageRating: 4.5,
    joinedAt: '2024-12-01',
  },
];

export const friends = users.filter((u) => u.id !== currentUser.id);

/**
 * Reviewers the current user does NOT follow — used to surface "popular reviews"
 * from outside your circle. Kept out of `users`/`friends` on purpose.
 */
export const communityUsers: User[] = [
  {
    id: 'u_006',
    username: 'tatian.food',
    name: 'Tatiana Veloso',
    email: 'tatiana@noma.app',
    bio: 'Caçadora de menu degustação.',
    avatar: 'https://i.pravatar.cc/240?img=31',
    followers: 9800,
    following: 210,
    reviewCount: 318,
    placesVisited: 402,
    city: 'São Paulo',
    badges: ['top_reviewer', 'gourmet'],
    favoriteCuisines: ['japonesa', 'contemporanea', 'francesa'],
    favoritePlaces: ['p_001', 'p_004'],
    averageRating: 4.7,
    joinedAt: '2023-03-12',
  },
  {
    id: 'u_007',
    username: 'bruno.garfo',
    name: 'Bruno Esteves',
    email: 'bruno@noma.app',
    bio: 'Crítico de boteco e alta gastronomia.',
    avatar: 'https://i.pravatar.cc/240?img=12',
    followers: 6400,
    following: 95,
    reviewCount: 256,
    placesVisited: 333,
    city: 'São Paulo',
    badges: ['bar_critic', 'night_owl'],
    favoriteCuisines: ['brasileira', 'italiana', 'vinhos'],
    favoritePlaces: ['p_002', 'p_005'],
    averageRating: 4.4,
    joinedAt: '2023-07-01',
  },
  {
    id: 'u_008',
    username: 'carol.prova',
    name: 'Carolina Pires',
    email: 'carolina@noma.app',
    bio: 'Provo tudo, conto pra você.',
    avatar: 'https://i.pravatar.cc/240?img=27',
    followers: 12300,
    following: 134,
    reviewCount: 489,
    placesVisited: 510,
    city: 'Rio de Janeiro',
    badges: ['top_reviewer', 'explorer', 'globetrotter'],
    favoriteCuisines: ['peruana', 'mediterranea', 'asiatica'],
    favoritePlaces: ['p_010', 'p_012'],
    averageRating: 4.6,
    joinedAt: '2022-11-20',
  },
];

export function getUserById(id: string): User | undefined {
  const fromBackend = runtimeUser(id);
  if (fromBackend || !USE_MOCKS) return fromBackend;
  return users.find((u) => u.id === id) ?? communityUsers.find((u) => u.id === id);
}

/** friends (excluding the current user) who have visited a place */
export function getVisitedFriends(friendIds?: string[]): User[] {
  if (!friendIds?.length) return [];
  const pool = runtimeFriends() ?? (USE_MOCKS ? friends : []);
  const byId = new Map(pool.map((u) => [u.id, u]));
  return friendIds
    .map((id) => byId.get(id) ?? runtimeUser(id))
    .filter((u): u is User => !!u);
}

/** a few extra reserved usernames to make availability checks feel real */
const reservedUsernames = ['noma', 'admin', 'gabriel', 'chef', 'food', 'support'];

export function isUsernameTaken(username: string, exceptUserId?: string): boolean {
  const normalized = username.trim().toLowerCase();
  if (reservedUsernames.includes(normalized)) return true;
  return users.some(
    (u) => u.id !== exceptUserId && u.username.toLowerCase() === normalized,
  );
}
