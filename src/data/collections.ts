import { Collection } from '@/types';
import { getPlaceById } from './places';
import { getUserById } from './users';

export const collections: Collection[] = [
  {
    id: 'c_001',
    title: 'Os melhores japoneses de São Paulo',
    description: 'Do omakase ao ramen de balcão — a curadoria definitiva da cozinha japonesa na cidade.',
    coverImage: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1200',
    creatorId: 'u_002',
    placeIds: ['p_017', 'p_012', 'p_018'],
    isRanked: true,
    likes: 248,
  },
  {
    id: 'c_002',
    title: 'Cafés para trabalhar',
    description: 'Wi-fi bom, mesa larga e café que sustenta a tarde inteira.',
    coverImage: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200',
    creatorId: 'u_005',
    placeIds: ['p_009', 'p_022', 'p_006'],
    isRanked: false,
    likes: 132,
  },
  {
    id: 'c_003',
    title: 'Bares escondidos de Pinheiros',
    description: 'Portas discretas, drinks sérios e aquela sensação de descoberta.',
    coverImage: 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=1200',
    creatorId: 'u_004',
    placeIds: ['p_005', 'p_011'],
    isRanked: false,
    likes: 187,
  },
  {
    id: 'c_004',
    title: 'Italianos para date',
    description: 'Massa fresca, luz baixa e carta de vinhos para impressionar.',
    coverImage: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200',
    creatorId: 'u_003',
    placeIds: ['p_015', 'p_016'],
    isRanked: true,
    likes: 95,
  },
  {
    id: 'c_005',
    title: 'Restaurantes para comemorações',
    description: 'Quando a ocasião pede algo memorável.',
    coverImage: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200',
    creatorId: 'u_002',
    placeIds: ['p_001', 'p_004', 'p_010', 'p_008'],
    isRanked: true,
    likes: 321,
  },
  {
    id: 'c_006',
    title: 'Brasileiros que valem a viagem',
    description: 'Da Amazônia ao interior, sabores que contam histórias.',
    coverImage: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=1200',
    creatorId: 'u_005',
    placeIds: ['p_002', 'p_008', 'p_013'],
    isRanked: false,
    likes: 176,
  },
];

export function getCollectionById(id: string): Collection | undefined {
  return collections.find((c) => c.id === id);
}

export function collectionPlaces(collection: Collection) {
  return collection.placeIds.map(getPlaceById).filter((p): p is NonNullable<typeof p> => !!p);
}

export function collectionCreator(collection: Collection) {
  return getUserById(collection.creatorId);
}
