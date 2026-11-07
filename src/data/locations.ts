export type LocationType = 'city' | 'neighborhood';

export interface LocationOption {
  type: LocationType;
  name: string;
}

export const cities = ['São Paulo', 'Rio de Janeiro'];

export const neighborhoods = [
  'Pinheiros',
  'Jardins',
  'Itaim Bibi',
  'Vila Madalena',
  'Moema',
  'Perdizes',
  'Higienópolis',
  'Liberdade',
  'Vila Mariana',
  'Consolação',
];

export const cityOptions: LocationOption[] = cities.map((name) => ({ type: 'city', name }));
export const neighborhoodOptions: LocationOption[] = neighborhoods.map((name) => ({
  type: 'neighborhood',
  name,
}));
export const allLocationOptions: LocationOption[] = [...cityOptions, ...neighborhoodOptions];

export function sameLocation(a: LocationOption, b: LocationOption): boolean {
  return a.type === b.type && a.name === b.name;
}
