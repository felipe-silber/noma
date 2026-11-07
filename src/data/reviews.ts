import { Review } from '@/types';

export const reviews: Review[] = [
  {
    id: 'r_001',
    userId: 'u_002',
    placeId: 'p_001',
    overallRating: 5.0,
    foodRating: 5.0,
    serviceRating: 4.8,
    atmosphereRating: 5.0,
    pricePerPerson: 380,
    reviewText:
      'Menu degustação que reconecta com o tempo certo das coisas. Cada prato é uma carta de amor à estação. Saí com vontade de voltar amanhã.',
    visitDate: '2026-05-22',
    companions: [{ id: 'u_003', name: 'Rafael Couto' }, { name: 'Camila' }],
    photos: [
      { uri: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200' },
      { uri: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200' },
    ],
    createdAt: '2026-05-23',
    likes: 28,
  },
  {
    id: 'r_002',
    userId: 'u_003',
    placeId: 'p_002',
    overallRating: 4.5,
    foodRating: 5.0,
    serviceRating: 4.0,
    atmosphereRating: 4.2,
    pricePerPerson: 150,
    reviewText:
      'Panceta crocante que faz justiça à fama. O lugar é elétrico, esperem um pouco mas vale.',
    visitDate: '2026-05-18',
    companions: [{ id: 'u_005', name: 'Juliana Andrade' }],
    photos: [
      { uri: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=1200' },
    ],
    createdAt: '2026-05-19',
    likes: 16,
  },
  {
    id: 'r_003',
    userId: 'u_004',
    placeId: 'p_003',
    overallRating: 5.0,
    foodRating: 4.5,
    serviceRating: 5.0,
    atmosphereRating: 5.0,
    pricePerPerson: 120,
    reviewText:
      'Um Negroni descansado em barril por 90 dias e jazz ao vivo. Ambiente perfeito.',
    visitDate: '2026-05-15',
    companions: [{ name: 'Pedro' }, { name: 'Aline' }],
    photos: [
      { uri: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=1200' },
    ],
    createdAt: '2026-05-16',
    likes: 41,
    likedByMe: true,
  },
  {
    id: 'r_004',
    userId: 'u_002',
    placeId: 'p_005',
    overallRating: 4.0,
    foodRating: 4.0,
    serviceRating: 4.5,
    atmosphereRating: 3.5,
    pricePerPerson: 95,
    reviewText:
      'Drinks bem executados. Achei o ambiente um pouco apertado, mas a curadoria do menu compensa.',
    visitDate: '2026-05-10',
    companions: [],
    photos: [],
    createdAt: '2026-05-11',
    likes: 9,
  },
  {
    id: 'r_005',
    userId: 'u_005',
    placeId: 'p_010',
    overallRating: 4.5,
    foodRating: 4.5,
    serviceRating: 4.0,
    atmosphereRating: 5.0,
    pricePerPerson: 250,
    reviewText:
      'Vista deslumbrante na hora do pôr do sol. A cozinha do Onildo continua incrível.',
    visitDate: '2026-05-08',
    companions: [{ id: 'u_002', name: 'Mariana Toledo' }],
    photos: [
      { uri: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200' },
    ],
    createdAt: '2026-05-09',
    likes: 22,
  },
  {
    id: 'r_006',
    userId: 'u_001',
    placeId: 'p_001',
    overallRating: 4.8,
    foodRating: 5.0,
    serviceRating: 4.6,
    atmosphereRating: 4.8,
    pricePerPerson: 360,
    reviewText:
      'Difícil colocar em palavras. Cada prato com história e técnica. Voltarei.',
    visitDate: '2026-04-15',
    companions: [{ id: 'u_002', name: 'Mariana Toledo' }],
    photos: [
      { uri: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200' },
    ],
    createdAt: '2026-04-16',
    likes: 12,
  },
  {
    id: 'r_007',
    userId: 'u_001',
    placeId: 'p_012',
    overallRating: 4.5,
    foodRating: 4.8,
    serviceRating: 4.0,
    atmosphereRating: 4.2,
    pricePerPerson: 110,
    reviewText: 'Ramen quentinho num dia frio. Caldos profundos e ovo no ponto.',
    visitDate: '2026-04-02',
    companions: [{ name: 'Tito' }],
    photos: [],
    createdAt: '2026-04-03',
    likes: 8,
  },
  {
    id: 'r_008',
    userId: 'u_001',
    placeId: 'p_011',
    overallRating: 4.2,
    foodRating: 4.0,
    serviceRating: 4.5,
    atmosphereRating: 4.5,
    pricePerPerson: 140,
    reviewText: 'Curadoria de naturais excelente, ótimo para um sábado sem pressa.',
    visitDate: '2026-03-20',
    companions: [{ id: 'u_004', name: 'Beatriz Lara' }],
    photos: [],
    createdAt: '2026-03-21',
    likes: 5,
  },
  // Popular reviews from people the current user does not follow (u_006–u_008)
  {
    id: 'r_101',
    userId: 'u_006',
    placeId: 'p_001',
    overallRating: 4.9,
    foodRating: 5.0,
    serviceRating: 4.8,
    atmosphereRating: 4.9,
    pricePerPerson: 320,
    reviewText: 'Melhor menu degustação do ano. Cada tempo conta uma história — vale cada centavo.',
    visitDate: '2026-05-28',
    companions: [],
    photos: [],
    createdAt: '2026-05-29',
    likes: 842,
  },
  {
    id: 'r_102',
    userId: 'u_008',
    placeId: 'p_004',
    overallRating: 4.8,
    foodRating: 4.9,
    serviceRating: 4.7,
    atmosphereRating: 4.9,
    pricePerPerson: 210,
    reviewText: 'Ambiente impecável e carta de vinhos surpreendente. Já quero voltar.',
    visitDate: '2026-05-24',
    companions: [],
    photos: [],
    createdAt: '2026-05-25',
    likes: 671,
  },
  {
    id: 'r_103',
    userId: 'u_007',
    placeId: 'p_002',
    overallRating: 4.6,
    foodRating: 4.7,
    serviceRating: 4.5,
    atmosphereRating: 4.6,
    pricePerPerson: 95,
    reviewText: 'Boteco que entrega: porções generosas, atendimento rápido e preço justo.',
    visitDate: '2026-05-19',
    companions: [],
    photos: [],
    createdAt: '2026-05-20',
    likes: 538,
  },
  {
    id: 'r_104',
    userId: 'u_008',
    placeId: 'p_012',
    overallRating: 4.7,
    foodRating: 4.8,
    serviceRating: 4.6,
    atmosphereRating: 4.7,
    pricePerPerson: 160,
    reviewText: 'Descoberta da temporada. Cozinha autoral afiada e sobremesa memorável.',
    visitDate: '2026-05-12',
    companions: [],
    photos: [],
    createdAt: '2026-05-13',
    likes: 415,
  },
];

export function getReviewById(id: string): Review | undefined {
  return reviews.find((r) => r.id === id);
}

export function getReviewsByPlace(placeId: string): Review[] {
  return reviews
    .filter((r) => r.placeId === placeId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getReviewsByUser(userId: string): Review[] {
  return reviews
    .filter((r) => r.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getFriendsFeed(friendIds: string[]): Review[] {
  return reviews
    .filter((r) => friendIds.includes(r.userId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
