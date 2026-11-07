import { Place, User } from '@/types';

/**
 * Catálogo de referência em memória, hidratado a partir do backend.
 *
 * As funções de lookup do mock (`getPlaceById`, `getUserById`, ...) consultam
 * este registro primeiro e só caem no seed quando ele está vazio (offline ou
 * antes da primeira carga). Assim os componentes compartilhados passam a
 * exibir dados reais sem precisar ser reescritos.
 */

const placeRegistry = new Map<string, Place>();
const userRegistry = new Map<string, User>();
let friendsList: User[] | null = null;

export function registerPlaces(places: Place[]): void {
  for (const place of places) {
    if (place?.id) placeRegistry.set(place.id, place);
  }
}

export function registerPlace(place?: Place | null): void {
  if (place?.id) placeRegistry.set(place.id, place);
}

export function registerUsers(users: (User | undefined | null)[]): void {
  for (const user of users) {
    if (user?.id) userRegistry.set(user.id, user);
  }
}

export function setFriends(users: User[]): void {
  friendsList = users;
  registerUsers(users);
}

export function runtimePlace(id: string): Place | undefined {
  return placeRegistry.get(id);
}

export function runtimeUser(id: string): User | undefined {
  return userRegistry.get(id);
}

export function runtimeFriends(): User[] | null {
  return friendsList;
}

export function clearCatalog(): void {
  placeRegistry.clear();
  userRegistry.clear();
  friendsList = null;
}
