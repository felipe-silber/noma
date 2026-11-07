import { useSyncExternalStore } from 'react';
import { LocationOption, sameLocation } from '@/data/locations';

interface RankingLocationState {
  location: LocationOption;
  recents: LocationOption[];
}

let state: RankingLocationState = {
  location: { type: 'city', name: 'São Paulo' },
  recents: [{ type: 'neighborhood', name: 'Pinheiros' }],
};

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function getSnapshot() {
  return state;
}

export function setRankingLocation(option: LocationOption) {
  state = {
    location: option,
    recents: [option, ...state.recents.filter((r) => !sameLocation(r, option))].slice(0, 5),
  };
  emit();
}

export function useRankingLocation(): RankingLocationState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
