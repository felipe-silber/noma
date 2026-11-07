import { Place } from '@/types';
import { USE_MOCKS } from '@/api/config';
import { runtimePlace } from './runtime';

type PlaceSeed = Omit<
  Place,
  | 'averageOverallRating'
  | 'averageFoodRating'
  | 'averageServiceRating'
  | 'averageAtmosphereRating'
  | 'averagePricePerPerson'
  | 'totalVisits'
  | 'friendsOverallRating'
  | 'friendsFoodRating'
  | 'friendsServiceRating'
  | 'friendsAtmosphereRating'
>;

const placeSeeds: PlaceSeed[] = [
  {
    id: 'p_001',
    name: 'Tuju',
    category: 'restaurant',
    cuisine: ['contemporanea', 'brasileira'],
    priceLevel: 4,
    amenities: [
      'reservas',
      'estacionamento',
      'cartao',
      'ar_condicionado',
      'vegetariano',
      'acessivel',
    ],
    rating: 4.8,
    reviewCount: 312,
    address: 'R. Fradique Coutinho, 1248',
    neighborhood: 'Vila Madalena',
    city: 'São Paulo',
    coordinates: { latitude: -23.5557, longitude: -46.6892 },
    coverImage:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200',
    photos: [
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200',
      'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200',
      'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200',
    ],
    description:
      'Cozinha autoral com horta própria e ingredientes do dia. Menu degustação inesquecível.',
    hours: 'Ter–Sáb · 19h–23h',
    phone: '+55 11 2691-0234',
    website: 'restaurantetuju.com',
    rank: 1,
    friendsVisitedIds: ['u_002', 'u_003'],
  },
  {
    id: 'p_002',
    name: 'A Casa do Porco',
    category: 'restaurant',
    cuisine: ['brasileira', 'contemporanea'],
    priceLevel: 3,
    amenities: [
      'cartao',
      'vale_refeicao',
      'ar_condicionado',
      'vegetariano',
      'acessivel',
      'musica_ao_vivo',
    ],
    rating: 4.7,
    reviewCount: 1284,
    address: 'R. Araújo, 124',
    neighborhood: 'República',
    city: 'São Paulo',
    coordinates: { latitude: -23.5479, longitude: -46.6431 },
    coverImage:
      'https://images.unsplash.com/photo-1544025162-d76694265947?w=1200',
    photos: [
      'https://images.unsplash.com/photo-1544025162-d76694265947?w=1200',
      'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1200',
    ],
    description:
      'Bar do Jefferson e Janaína Rueda. Porco em todas as suas formas.',
    hours: 'Ter–Dom · 12h–22h',
    rank: 2,
    friendsVisitedIds: ['u_002', 'u_003', 'u_005'],
  },
  {
    id: 'p_003',
    name: 'SubAstor',
    category: 'bar',
    cuisine: ['coqueteis'],
    priceLevel: 3,
    amenities: ['reservas', 'cartao', 'ar_condicionado', 'musica_ao_vivo'],
    rating: 4.6,
    reviewCount: 521,
    address: 'R. Delfina, 163',
    neighborhood: 'Vila Madalena',
    city: 'São Paulo',
    coordinates: { latitude: -23.5566, longitude: -46.6889 },
    coverImage:
      'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=1200',
    photos: [
      'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=1200',
      'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=1200',
    ],
    description: 'Coquetelaria clássica em um porão íntimo. Luz baixa, jazz e gelo grande.',
    hours: 'Qua–Sáb · 19h–02h',
    rank: 3,
    friendsVisitedIds: ['u_002', 'u_004'],
  },
  {
    id: 'p_004',
    name: 'Maní',
    category: 'restaurant',
    cuisine: ['contemporanea', 'mediterranea'],
    priceLevel: 4,
    amenities: [
      'reservas',
      'estacionamento',
      'cartao',
      'ar_condicionado',
      'vegetariano',
      'acessivel',
      'area_externa',
    ],
    rating: 4.6,
    reviewCount: 892,
    address: 'R. Joaquim Antunes, 210',
    neighborhood: 'Jardins',
    city: 'São Paulo',
    coordinates: { latitude: -23.5732, longitude: -46.6822 },
    coverImage:
      'https://images.unsplash.com/photo-1592861956120-e524fc739696?w=1200',
    photos: [
      'https://images.unsplash.com/photo-1592861956120-e524fc739696?w=1200',
      'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=1200',
    ],
    description: 'Helena Rizzo no comando. Cozinha sensível, ambiente acolhedor.',
    hours: 'Ter–Dom · 12h30–23h',
    rank: 4,
    friendsVisitedIds: ['u_003'],
  },
  {
    id: 'p_005',
    name: 'Guilhotina Bar',
    category: 'bar',
    cuisine: ['coqueteis'],
    priceLevel: 3,
    amenities: ['cartao', 'ar_condicionado', 'musica_ao_vivo', 'area_externa'],
    rating: 4.5,
    reviewCount: 318,
    address: 'R. Mateus Grou, 89',
    neighborhood: 'Pinheiros',
    city: 'São Paulo',
    coordinates: { latitude: -23.5662, longitude: -46.6829 },
    coverImage:
      'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=1200',
    photos: [
      'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=1200',
    ],
    description: 'Bar de coquetéis premiado. Ambiente intimista, drinks autorais.',
    hours: 'Ter–Sáb · 19h–01h',
    rank: 5,
    friendsVisitedIds: ['u_002', 'u_004'],
  },
  {
    id: 'p_006',
    name: 'Komah',
    category: 'restaurant',
    cuisine: ['asiatica'],
    priceLevel: 2,
    amenities: ['vale_refeicao', 'cartao', 'wifi', 'vegetariano', 'delivery'],
    rating: 4.5,
    reviewCount: 446,
    address: 'R. Augusta, 1500',
    neighborhood: 'Consolação',
    city: 'São Paulo',
    coordinates: { latitude: -23.5556, longitude: -46.6602 },
    coverImage:
      'https://images.unsplash.com/photo-1526318896980-cf78c088247c?w=1200',
    photos: [
      'https://images.unsplash.com/photo-1526318896980-cf78c088247c?w=1200',
    ],
    description: 'Cozinha coreana contemporânea da chef Paulinha Shin.',
    hours: 'Ter–Dom · 12h–22h',
    rank: 6,
  },
  {
    id: 'p_007',
    name: 'Bar Brahma',
    category: 'bar',
    cuisine: ['cervejaria', 'brasileira'],
    priceLevel: 2,
    amenities: [
      'cartao',
      'vale_refeicao',
      'ar_condicionado',
      'musica_ao_vivo',
      'acessivel',
      'area_externa',
      'wifi',
    ],
    rating: 4.2,
    reviewCount: 1820,
    address: 'Av. São João, 677',
    neighborhood: 'Centro',
    city: 'São Paulo',
    coordinates: { latitude: -23.5447, longitude: -46.6406 },
    coverImage:
      'https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=1200',
    photos: [
      'https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=1200',
    ],
    description: 'Bar histórico no centro de São Paulo. Tradição e chope gelado.',
    hours: 'Seg–Sáb · 12h–02h',
    friendsVisitedIds: ['u_003'],
  },
  {
    id: 'p_008',
    name: 'Casa Tucupi',
    category: 'restaurant',
    cuisine: ['brasileira'],
    priceLevel: 3,
    amenities: ['reservas', 'cartao', 'vale_refeicao', 'ar_condicionado', 'vegetariano'],
    rating: 4.7,
    reviewCount: 234,
    address: 'R. Bandeira Paulista, 702',
    neighborhood: 'Itaim Bibi',
    city: 'São Paulo',
    coordinates: { latitude: -23.582, longitude: -46.673 },
    coverImage:
      'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200',
    photos: [
      'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200',
    ],
    description: 'Sabores amazônicos em prato fino.',
    hours: 'Ter–Sáb · 19h–23h30',
    rank: 7,
  },
  {
    id: 'p_009',
    name: 'Padaria da Esquina',
    category: 'bakery',
    cuisine: ['brasileira'],
    priceLevel: 2,
    amenities: [
      'vale_refeicao',
      'cartao',
      'wifi',
      'pet_friendly',
      'area_externa',
      'delivery',
      'vegetariano',
      'acessivel',
    ],
    rating: 4.4,
    reviewCount: 612,
    address: 'R. Fradique Coutinho, 970',
    neighborhood: 'Vila Madalena',
    city: 'São Paulo',
    coordinates: { latitude: -23.5571, longitude: -46.6881 },
    coverImage:
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200',
    photos: [
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200',
    ],
    description: 'Pão na pedra, cafezinho e o melhor croissant da Vila.',
    hours: 'Todos os dias · 7h–20h',
  },
  {
    id: 'p_010',
    name: 'Notiê',
    category: 'rooftop',
    cuisine: ['contemporanea', 'brasileira'],
    priceLevel: 4,
    amenities: [
      'reservas',
      'cartao',
      'estacionamento',
      'ar_condicionado',
      'acessivel',
      'musica_ao_vivo',
      'area_externa',
    ],
    rating: 4.6,
    reviewCount: 287,
    address: 'Praça Dom José Gaspar, 134',
    neighborhood: 'República',
    city: 'São Paulo',
    coordinates: { latitude: -23.5471, longitude: -46.6431 },
    coverImage:
      'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200',
    photos: [
      'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200',
    ],
    description: 'Rooftop com vista para o centro. Cozinha autoral de Onildo Rocha.',
    hours: 'Qua–Dom · 19h–23h',
    rank: 8,
    friendsVisitedIds: ['u_002'],
  },
  {
    id: 'p_011',
    name: 'Bar dos Arcos',
    category: 'wine_bar',
    cuisine: ['vinhos', 'mediterranea'],
    priceLevel: 3,
    amenities: ['reservas', 'cartao', 'ar_condicionado', 'vegetariano', 'area_externa'],
    rating: 4.5,
    reviewCount: 178,
    address: 'R. Lisboa, 56',
    neighborhood: 'Pinheiros',
    city: 'São Paulo',
    coordinates: { latitude: -23.5634, longitude: -46.6852 },
    coverImage:
      'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=1200',
    photos: [
      'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=1200',
    ],
    description: 'Wine bar de bairro com rótulos naturais e tábuas de queijo.',
    hours: 'Ter–Sáb · 18h–00h',
    friendsVisitedIds: ['u_002'],
  },
  {
    id: 'p_012',
    name: 'Tan Tan',
    category: 'restaurant',
    cuisine: ['asiatica', 'japonesa'],
    priceLevel: 3,
    amenities: [
      'cartao',
      'vale_refeicao',
      'ar_condicionado',
      'vegetariano',
      'delivery',
      'wifi',
    ],
    rating: 4.5,
    reviewCount: 542,
    address: 'R. Fradique Coutinho, 1067',
    neighborhood: 'Vila Madalena',
    city: 'São Paulo',
    coordinates: { latitude: -23.5559, longitude: -46.6884 },
    coverImage:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1200',
    photos: [
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1200',
    ],
    description: 'Ramen e izakaya por Thiago Bañares.',
    hours: 'Ter–Dom · 19h–00h',
    friendsVisitedIds: ['u_003', 'u_004'],
  },
  {
    id: 'p_013',
    name: 'Cepa Moema',
    category: 'restaurant',
    cuisine: ['contemporanea', 'brasileira'],
    priceLevel: 3,
    amenities: [
      'reservas',
      'cartao',
      'estacionamento',
      'ar_condicionado',
      'area_externa',
      'pet_friendly',
    ],
    rating: 4.4,
    reviewCount: 198,
    address: 'Al. dos Maracatins, 92',
    neighborhood: 'Moema',
    city: 'São Paulo',
    coordinates: { latitude: -23.6005, longitude: -46.6647 },
    coverImage: 'https://images.unsplash.com/photo-1592861956120-e524fc739696?w=1200',
    photos: ['https://images.unsplash.com/photo-1592861956120-e524fc739696?w=1200'],
    description: 'Cozinha de bairro com brasa e horta própria.',
    hours: 'Ter–Dom · 12h–23h',
  },
  {
    id: 'p_014',
    name: 'Alto Bar',
    category: 'bar',
    cuisine: ['coqueteis'],
    priceLevel: 3,
    amenities: ['cartao', 'ar_condicionado', 'musica_ao_vivo'],
    rating: 4.2,
    reviewCount: 142,
    address: 'Av. Moema, 300',
    neighborhood: 'Moema',
    city: 'São Paulo',
    coordinates: { latitude: -23.5982, longitude: -46.6657 },
    coverImage: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=1200',
    photos: ['https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=1200'],
    description: 'Coquetelaria descontraída com varanda aberta.',
    hours: 'Qua–Sáb · 18h–01h',
  },
  {
    id: 'p_015',
    name: 'Trattoria Perdizes',
    category: 'restaurant',
    cuisine: ['italiana'],
    priceLevel: 3,
    amenities: [
      'reservas',
      'cartao',
      'vale_refeicao',
      'ar_condicionado',
      'vegetariano',
      'acessivel',
      'delivery',
    ],
    rating: 4.5,
    reviewCount: 264,
    address: 'R. Cardoso de Almeida, 1200',
    neighborhood: 'Perdizes',
    city: 'São Paulo',
    coordinates: { latitude: -23.5366, longitude: -46.6745 },
    coverImage: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200',
    photos: ['https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200'],
    description: 'Massas frescas feitas à mão e clássicos do sul da Itália.',
    hours: 'Ter–Dom · 12h–23h',
  },
  {
    id: 'p_016',
    name: 'Cantina Higienópolis',
    category: 'restaurant',
    cuisine: ['italiana', 'mediterranea'],
    priceLevel: 3,
    amenities: [
      'cartao',
      'vale_refeicao',
      'estacionamento',
      'ar_condicionado',
      'vegetariano',
      'acessivel',
    ],
    rating: 4.3,
    reviewCount: 176,
    address: 'Av. Higienópolis, 618',
    neighborhood: 'Higienópolis',
    city: 'São Paulo',
    coordinates: { latitude: -23.5419, longitude: -46.6573 },
    coverImage: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=1200',
    photos: ['https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=1200'],
    description: 'Cantina tradicional de família, porções generosas.',
    hours: 'Ter–Dom · 12h–22h30',
  },
  {
    id: 'p_017',
    name: 'Sushi Yamato',
    category: 'restaurant',
    cuisine: ['japonesa', 'asiatica'],
    priceLevel: 4,
    amenities: ['reservas', 'cartao', 'estacionamento', 'ar_condicionado', 'acessivel'],
    rating: 4.7,
    reviewCount: 388,
    address: 'R. Galvão Bueno, 425',
    neighborhood: 'Liberdade',
    city: 'São Paulo',
    coordinates: { latitude: -23.5587, longitude: -46.6354 },
    coverImage: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1200',
    photos: ['https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1200'],
    description: 'Omakase intimista com peixe do dia e balcão de 8 lugares.',
    hours: 'Ter–Sáb · 19h–23h',
    friendsVisitedIds: ['u_004'],
  },
  {
    id: 'p_018',
    name: 'Ramen Liberdade',
    category: 'restaurant',
    cuisine: ['japonesa', 'asiatica'],
    priceLevel: 2,
    amenities: [
      'vale_refeicao',
      'cartao',
      'wifi',
      'vegetariano',
      'delivery',
      'ar_condicionado',
    ],
    rating: 4.5,
    reviewCount: 512,
    address: 'R. dos Estudantes, 88',
    neighborhood: 'Liberdade',
    city: 'São Paulo',
    coordinates: { latitude: -23.5601, longitude: -46.6339 },
    coverImage: 'https://images.unsplash.com/photo-1526318896980-cf78c088247c?w=1200',
    photos: ['https://images.unsplash.com/photo-1526318896980-cf78c088247c?w=1200'],
    description: 'Tonkotsu encorpado e gyozas crocantes a noite toda.',
    hours: 'Todos os dias · 18h–00h',
  },
  {
    id: 'p_019',
    name: 'Bistrô Vila Mariana',
    category: 'restaurant',
    cuisine: ['francesa', 'contemporanea'],
    priceLevel: 3,
    amenities: [
      'reservas',
      'cartao',
      'ar_condicionado',
      'vegetariano',
      'area_externa',
      'pet_friendly',
    ],
    rating: 4.4,
    reviewCount: 211,
    address: 'R. Domingos de Morais, 540',
    neighborhood: 'Vila Mariana',
    city: 'São Paulo',
    coordinates: { latitude: -23.5894, longitude: -46.6345 },
    coverImage: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200',
    photos: ['https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200'],
    description: 'Bistrô de esquina com clássicos franceses e carta de vinhos.',
    hours: 'Ter–Dom · 12h–23h',
  },
  {
    id: 'p_020',
    name: 'Boteco do Largo',
    category: 'bar',
    cuisine: ['cervejaria', 'brasileira'],
    priceLevel: 2,
    amenities: [
      'cartao',
      'vale_refeicao',
      'area_externa',
      'musica_ao_vivo',
      'pet_friendly',
      'wifi',
    ],
    rating: 4.1,
    reviewCount: 430,
    address: 'R. Sena Madureira, 1100',
    neighborhood: 'Vila Mariana',
    city: 'São Paulo',
    coordinates: { latitude: -23.5912, longitude: -46.6398 },
    coverImage: 'https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=1200',
    photos: ['https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=1200'],
    description: 'Chope gelado, petiscos e mesa na calçada.',
    hours: 'Seg–Sáb · 17h–01h',
  },
  {
    id: 'p_021',
    name: 'Adega dos Jardins',
    category: 'wine_bar',
    cuisine: ['vinhos', 'mediterranea'],
    priceLevel: 4,
    amenities: ['reservas', 'cartao', 'estacionamento', 'ar_condicionado', 'vegetariano'],
    rating: 4.6,
    reviewCount: 159,
    address: 'R. Oscar Freire, 720',
    neighborhood: 'Jardins',
    city: 'São Paulo',
    coordinates: { latitude: -23.5627, longitude: -46.6698 },
    coverImage: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=1200',
    photos: ['https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=1200'],
    description: 'Rótulos europeus e tábuas curadas em ambiente sofisticado.',
    hours: 'Ter–Sáb · 18h–00h',
    friendsVisitedIds: ['u_002'],
  },
  {
    id: 'p_022',
    name: 'Comuna Pinheiros',
    category: 'restaurant',
    cuisine: ['contemporanea', 'vegetariana'],
    priceLevel: 3,
    amenities: [
      'cartao',
      'vale_refeicao',
      'wifi',
      'vegetariano',
      'pet_friendly',
      'area_externa',
      'delivery',
      'acessivel',
    ],
    rating: 4.5,
    reviewCount: 245,
    address: 'R. dos Pinheiros, 480',
    neighborhood: 'Pinheiros',
    city: 'São Paulo',
    coordinates: { latitude: -23.5645, longitude: -46.6812 },
    coverImage: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200',
    photos: ['https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200'],
    description: 'Cozinha vegetal sazonal e fermentados da casa.',
    hours: 'Ter–Dom · 12h–22h',
  },
  {
    id: 'p_023',
    name: 'Itaim Social',
    category: 'bar',
    cuisine: ['coqueteis', 'vinhos'],
    priceLevel: 4,
    amenities: [
      'reservas',
      'cartao',
      'estacionamento',
      'ar_condicionado',
      'musica_ao_vivo',
      'area_externa',
    ],
    rating: 4.3,
    reviewCount: 287,
    address: 'R. Joaquim Floriano, 250',
    neighborhood: 'Itaim Bibi',
    city: 'São Paulo',
    coordinates: { latitude: -23.5836, longitude: -46.6759 },
    coverImage: 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=1200',
    photos: ['https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=1200'],
    description: 'Drinks autorais e DJ nas sextas. Point do after office.',
    hours: 'Qua–Sáb · 18h–02h',
  },
];

import { reviews as _reviews } from './reviews';
import { friends as _friends } from './users';

const _friendIds = new Set(_friends.map((u) => u.id));

function _avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return Number((nums.reduce((s, n) => s + n, 0) / nums.length).toFixed(2));
}

export const places: Place[] = placeSeeds.map((seed) => {
  const placeReviews = _reviews.filter((r) => r.placeId === seed.id);
  const friendReviews = placeReviews.filter((r) => _friendIds.has(r.userId));

  const overall = _avg(placeReviews.map((r) => r.overallRating));
  const food = _avg(placeReviews.map((r) => r.foodRating));
  const service = _avg(placeReviews.map((r) => r.serviceRating));
  const atmosphere = _avg(placeReviews.map((r) => r.atmosphereRating));
  const price = _avg(placeReviews.map((r) => r.pricePerPerson));
  const priceByLevel = [0, 40, 90, 170, 300][seed.priceLevel] ?? 120;

  const seedHash = seed.id
    .split('')
    .reduce((s, c) => s + c.charCodeAt(0), 0);
  const fillRating = (v: number, offset: number) => {
    if (v > 0) return v;
    const jitter = (((seedHash + offset) % 5) - 2) / 10;
    return Number(Math.min(5, Math.max(3.5, seed.rating + jitter)).toFixed(1));
  };

  return {
    ...seed,
    averageOverallRating: overall || seed.rating,
    averageFoodRating: fillRating(food, 1),
    averageServiceRating: fillRating(service, 2),
    averageAtmosphereRating: fillRating(atmosphere, 3),
    averagePricePerPerson: Math.round(price || priceByLevel),
    totalVisits: Math.round(seed.reviewCount * (1.4 + ((seedHash % 7) * 0.1))),
    friendsOverallRating: friendReviews.length
      ? _avg(friendReviews.map((r) => r.overallRating))
      : undefined,
    friendsFoodRating: friendReviews.length
      ? _avg(friendReviews.map((r) => r.foodRating))
      : undefined,
    friendsServiceRating: friendReviews.length
      ? _avg(friendReviews.map((r) => r.serviceRating))
      : undefined,
    friendsAtmosphereRating: friendReviews.length
      ? _avg(friendReviews.map((r) => r.atmosphereRating))
      : undefined,
  };
});

/**
 * Busca no catálogo hidratado pelo backend. Só cai no seed quando os mocks
 * estão ligados (`EXPO_PUBLIC_USE_MOCKS=true`) — do contrário devolve
 * undefined, para nunca misturar dado fictício com dado real.
 */
export function getPlaceById(id: string): Place | undefined {
  return runtimePlace(id) ?? (USE_MOCKS ? places.find((p) => p.id === id) : undefined);
}

export function getPlacesByCategory(category: string): Place[] {
  return places.filter((p) => p.category === category);
}

export function getTopPlaces(limit = 5): Place[] {
  return [...places].sort((a, b) => b.rating - a.rating).slice(0, limit);
}

/**
 * "Destaque da semana" — composite buzz score combining rating, volume of
 * reviews and a deterministic recency/engagement signal so the Top 3 feels
 * like a living, weekly-updated ranking rather than a static rating sort.
 */
export function getTrendingPlaces(limit = 3): Place[] {
  return [...places]
    .map((p) => {
      const recencyBuzz = (p.id.charCodeAt(p.id.length - 1) % 7) * 0.06;
      const popularity = Math.min(p.reviewCount / 1200, 0.6);
      const score = p.averageOverallRating + popularity + recencyBuzz;
      return { place: p, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.place);
}
