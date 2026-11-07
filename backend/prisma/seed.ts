/* eslint-disable no-console */
import { PrismaClient, Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { buildAliases, normalizeName } from '../src/places/normalize';

const prisma = new PrismaClient();

const DEFAULT_PASSWORD = 'noma1234';

// ----------------------------------------------------------------------------
// Dados (espelham o mock do frontend, com IDs estáveis)
// ----------------------------------------------------------------------------

const users = [
  {
    id: 'u_001',
    username: 'felipe',
    displayName: 'Felipe Silber',
    email: 'felipe@noma.app',
    bio: 'Em busca do próximo prato memorável.',
    avatarUrl: 'https://i.pravatar.cc/240?img=12',
    city: 'São Paulo',
    badges: ['explorer', 'gourmet', 'early_adopter'],
  },
  {
    id: 'u_002',
    username: 'mariana.t',
    displayName: 'Mariana Toledo',
    email: 'mariana@noma.app',
    bio: 'Vinhos, queijos e luz baixa.',
    avatarUrl: 'https://i.pravatar.cc/240?img=47',
    city: 'São Paulo',
    badges: ['top_reviewer', 'bar_critic', 'night_owl'],
  },
  {
    id: 'u_003',
    username: 'rafa.cozinha',
    displayName: 'Rafael Couto',
    email: 'rafael@noma.app',
    bio: 'Chef de fim de semana.',
    avatarUrl: 'https://i.pravatar.cc/240?img=33',
    city: 'São Paulo',
    badges: ['gourmet', 'explorer'],
  },
  {
    id: 'u_004',
    username: 'bia.bar',
    displayName: 'Beatriz Lara',
    email: 'beatriz@noma.app',
    bio: 'Cocktails, sempre.',
    avatarUrl: 'https://i.pravatar.cc/240?img=23',
    city: 'São Paulo',
    badges: ['bar_critic', 'night_owl'],
  },
  {
    id: 'u_005',
    username: 'ju.eats',
    displayName: 'Juliana Andrade',
    email: 'juliana@noma.app',
    bio: 'Curadora de cantinhos.',
    avatarUrl: 'https://i.pravatar.cc/240?img=44',
    city: 'Rio de Janeiro',
    badges: ['explorer', 'globetrotter'],
  },
];

type PlaceSeed = {
  id: string;
  name: string;
  category: Prisma.PlaceCreateInput['category'];
  cuisine: Prisma.PlaceCreateInput['cuisine'];
  priceLevel: number;
  address: string;
  neighborhood: string;
  city: string;
  latitude: number;
  longitude: number;
  coverImageUrl: string;
  photos: string[];
  description: string;
  hours?: string;
  phone?: string;
  website?: string;
  reviewCount: number;
  rating: number;
};

const places: PlaceSeed[] = [
  { id: 'p_001', name: 'Tuju', category: 'restaurant', cuisine: ['contemporanea', 'brasileira'], priceLevel: 4, rating: 4.8, reviewCount: 312, address: 'R. Fradique Coutinho, 1248', neighborhood: 'Vila Madalena', city: 'São Paulo', latitude: -23.5557, longitude: -46.6892, coverImageUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200', photos: ['https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200', 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200', 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200'], description: 'Cozinha autoral com horta própria e ingredientes do dia. Menu degustação inesquecível.', hours: 'Ter–Sáb · 19h–23h', phone: '+55 11 2691-0234', website: 'restaurantetuju.com' },
  { id: 'p_002', name: 'A Casa do Porco', category: 'restaurant', cuisine: ['brasileira', 'contemporanea'], priceLevel: 3, rating: 4.7, reviewCount: 1284, address: 'R. Araújo, 124', neighborhood: 'República', city: 'São Paulo', latitude: -23.5479, longitude: -46.6431, coverImageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=1200', photos: ['https://images.unsplash.com/photo-1544025162-d76694265947?w=1200', 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1200'], description: 'Bar do Jefferson e Janaína Rueda. Porco em todas as suas formas.', hours: 'Ter–Dom · 12h–22h' },
  { id: 'p_003', name: 'SubAstor', category: 'bar', cuisine: ['coqueteis'], priceLevel: 3, rating: 4.6, reviewCount: 521, address: 'R. Delfina, 163', neighborhood: 'Vila Madalena', city: 'São Paulo', latitude: -23.5566, longitude: -46.6889, coverImageUrl: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=1200', photos: ['https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=1200', 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=1200'], description: 'Coquetelaria clássica em um porão íntimo. Luz baixa, jazz e gelo grande.', hours: 'Qua–Sáb · 19h–02h' },
  { id: 'p_004', name: 'Maní', category: 'restaurant', cuisine: ['contemporanea', 'mediterranea'], priceLevel: 4, rating: 4.6, reviewCount: 892, address: 'R. Joaquim Antunes, 210', neighborhood: 'Jardins', city: 'São Paulo', latitude: -23.5732, longitude: -46.6822, coverImageUrl: 'https://images.unsplash.com/photo-1592861956120-e524fc739696?w=1200', photos: ['https://images.unsplash.com/photo-1592861956120-e524fc739696?w=1200', 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=1200'], description: 'Helena Rizzo no comando. Cozinha sensível, ambiente acolhedor.', hours: 'Ter–Dom · 12h30–23h' },
  { id: 'p_005', name: 'Guilhotina Bar', category: 'bar', cuisine: ['coqueteis'], priceLevel: 3, rating: 4.5, reviewCount: 318, address: 'R. Mateus Grou, 89', neighborhood: 'Pinheiros', city: 'São Paulo', latitude: -23.5662, longitude: -46.6829, coverImageUrl: 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=1200', photos: ['https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=1200'], description: 'Bar de coquetéis premiado. Ambiente intimista, drinks autorais.', hours: 'Ter–Sáb · 19h–01h' },
  { id: 'p_006', name: 'Komah', category: 'restaurant', cuisine: ['asiatica'], priceLevel: 2, rating: 4.5, reviewCount: 446, address: 'R. Augusta, 1500', neighborhood: 'Consolação', city: 'São Paulo', latitude: -23.5556, longitude: -46.6602, coverImageUrl: 'https://images.unsplash.com/photo-1526318896980-cf78c088247c?w=1200', photos: ['https://images.unsplash.com/photo-1526318896980-cf78c088247c?w=1200'], description: 'Cozinha coreana contemporânea da chef Paulinha Shin.', hours: 'Ter–Dom · 12h–22h' },
  { id: 'p_007', name: 'Bar Brahma', category: 'bar', cuisine: ['cervejaria', 'brasileira'], priceLevel: 2, rating: 4.2, reviewCount: 1820, address: 'Av. São João, 677', neighborhood: 'Centro', city: 'São Paulo', latitude: -23.5447, longitude: -46.6406, coverImageUrl: 'https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=1200', photos: ['https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=1200'], description: 'Bar histórico no centro de São Paulo. Tradição e chope gelado.', hours: 'Seg–Sáb · 12h–02h' },
  { id: 'p_008', name: 'Casa Tucupi', category: 'restaurant', cuisine: ['brasileira'], priceLevel: 3, rating: 4.7, reviewCount: 234, address: 'R. Bandeira Paulista, 702', neighborhood: 'Itaim Bibi', city: 'São Paulo', latitude: -23.582, longitude: -46.673, coverImageUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200', photos: ['https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200'], description: 'Sabores amazônicos em prato fino.', hours: 'Ter–Sáb · 19h–23h30' },
  { id: 'p_009', name: 'Padaria da Esquina', category: 'bakery', cuisine: ['brasileira'], priceLevel: 2, rating: 4.4, reviewCount: 612, address: 'R. Fradique Coutinho, 970', neighborhood: 'Vila Madalena', city: 'São Paulo', latitude: -23.5571, longitude: -46.6881, coverImageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200', photos: ['https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200'], description: 'Pão na pedra, cafezinho e o melhor croissant da Vila.', hours: 'Todos os dias · 7h–20h' },
  { id: 'p_010', name: 'Notiê', category: 'rooftop', cuisine: ['contemporanea', 'brasileira'], priceLevel: 4, rating: 4.6, reviewCount: 287, address: 'Praça Dom José Gaspar, 134', neighborhood: 'República', city: 'São Paulo', latitude: -23.5471, longitude: -46.6431, coverImageUrl: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200', photos: ['https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200'], description: 'Rooftop com vista para o centro. Cozinha autoral de Onildo Rocha.', hours: 'Qua–Dom · 19h–23h' },
  { id: 'p_011', name: 'Bar dos Arcos', category: 'wine_bar', cuisine: ['vinhos', 'mediterranea'], priceLevel: 3, rating: 4.5, reviewCount: 178, address: 'R. Lisboa, 56', neighborhood: 'Pinheiros', city: 'São Paulo', latitude: -23.5634, longitude: -46.6852, coverImageUrl: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=1200', photos: ['https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=1200'], description: 'Wine bar de bairro com rótulos naturais e tábuas de queijo.', hours: 'Ter–Sáb · 18h–00h' },
  { id: 'p_012', name: 'Tan Tan', category: 'restaurant', cuisine: ['asiatica', 'japonesa'], priceLevel: 3, rating: 4.5, reviewCount: 542, address: 'R. Fradique Coutinho, 1067', neighborhood: 'Vila Madalena', city: 'São Paulo', latitude: -23.5559, longitude: -46.6884, coverImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1200', photos: ['https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1200'], description: 'Ramen e izakaya por Thiago Bañares.', hours: 'Ter–Dom · 19h–00h' },
  { id: 'p_013', name: 'Cepa Moema', category: 'restaurant', cuisine: ['contemporanea', 'brasileira'], priceLevel: 3, rating: 4.4, reviewCount: 198, address: 'Al. dos Maracatins, 92', neighborhood: 'Moema', city: 'São Paulo', latitude: -23.6005, longitude: -46.6647, coverImageUrl: 'https://images.unsplash.com/photo-1592861956120-e524fc739696?w=1200', photos: ['https://images.unsplash.com/photo-1592861956120-e524fc739696?w=1200'], description: 'Cozinha de bairro com brasa e horta própria.', hours: 'Ter–Dom · 12h–23h' },
  { id: 'p_014', name: 'Alto Bar', category: 'bar', cuisine: ['coqueteis'], priceLevel: 3, rating: 4.2, reviewCount: 142, address: 'Av. Moema, 300', neighborhood: 'Moema', city: 'São Paulo', latitude: -23.5982, longitude: -46.6657, coverImageUrl: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=1200', photos: ['https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=1200'], description: 'Coquetelaria descontraída com varanda aberta.', hours: 'Qua–Sáb · 18h–01h' },
  { id: 'p_015', name: 'Trattoria Perdizes', category: 'restaurant', cuisine: ['italiana'], priceLevel: 3, rating: 4.5, reviewCount: 264, address: 'R. Cardoso de Almeida, 1200', neighborhood: 'Perdizes', city: 'São Paulo', latitude: -23.5366, longitude: -46.6745, coverImageUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200', photos: ['https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200'], description: 'Massas frescas feitas à mão e clássicos do sul da Itália.', hours: 'Ter–Dom · 12h–23h' },
  { id: 'p_016', name: 'Cantina Higienópolis', category: 'restaurant', cuisine: ['italiana', 'mediterranea'], priceLevel: 3, rating: 4.3, reviewCount: 176, address: 'Av. Higienópolis, 618', neighborhood: 'Higienópolis', city: 'São Paulo', latitude: -23.5419, longitude: -46.6573, coverImageUrl: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=1200', photos: ['https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=1200'], description: 'Cantina tradicional de família, porções generosas.', hours: 'Ter–Dom · 12h–22h30' },
  { id: 'p_017', name: 'Sushi Yamato', category: 'restaurant', cuisine: ['japonesa', 'asiatica'], priceLevel: 4, rating: 4.7, reviewCount: 388, address: 'R. Galvão Bueno, 425', neighborhood: 'Liberdade', city: 'São Paulo', latitude: -23.5587, longitude: -46.6354, coverImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1200', photos: ['https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1200'], description: 'Omakase intimista com peixe do dia e balcão de 8 lugares.', hours: 'Ter–Sáb · 19h–23h' },
  { id: 'p_018', name: 'Ramen Liberdade', category: 'restaurant', cuisine: ['japonesa', 'asiatica'], priceLevel: 2, rating: 4.5, reviewCount: 512, address: 'R. dos Estudantes, 88', neighborhood: 'Liberdade', city: 'São Paulo', latitude: -23.5601, longitude: -46.6339, coverImageUrl: 'https://images.unsplash.com/photo-1526318896980-cf78c088247c?w=1200', photos: ['https://images.unsplash.com/photo-1526318896980-cf78c088247c?w=1200'], description: 'Tonkotsu encorpado e gyozas crocantes a noite toda.', hours: 'Todos os dias · 18h–00h' },
  { id: 'p_019', name: 'Bistrô Vila Mariana', category: 'restaurant', cuisine: ['francesa', 'contemporanea'], priceLevel: 3, rating: 4.4, reviewCount: 211, address: 'R. Domingos de Morais, 540', neighborhood: 'Vila Mariana', city: 'São Paulo', latitude: -23.5894, longitude: -46.6345, coverImageUrl: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200', photos: ['https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200'], description: 'Bistrô de esquina com clássicos franceses e carta de vinhos.', hours: 'Ter–Dom · 12h–23h' },
  { id: 'p_020', name: 'Boteco do Largo', category: 'bar', cuisine: ['cervejaria', 'brasileira'], priceLevel: 2, rating: 4.1, reviewCount: 430, address: 'R. Sena Madureira, 1100', neighborhood: 'Vila Mariana', city: 'São Paulo', latitude: -23.5912, longitude: -46.6398, coverImageUrl: 'https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=1200', photos: ['https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=1200'], description: 'Chope gelado, petiscos e mesa na calçada.', hours: 'Seg–Sáb · 17h–01h' },
  { id: 'p_021', name: 'Adega dos Jardins', category: 'wine_bar', cuisine: ['vinhos', 'mediterranea'], priceLevel: 4, rating: 4.6, reviewCount: 159, address: 'R. Oscar Freire, 720', neighborhood: 'Jardins', city: 'São Paulo', latitude: -23.5627, longitude: -46.6698, coverImageUrl: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=1200', photos: ['https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=1200'], description: 'Rótulos europeus e tábuas curadas em ambiente sofisticado.', hours: 'Ter–Sáb · 18h–00h' },
  { id: 'p_022', name: 'Comuna Pinheiros', category: 'restaurant', cuisine: ['contemporanea', 'vegetariana'], priceLevel: 3, rating: 4.5, reviewCount: 245, address: 'R. dos Pinheiros, 480', neighborhood: 'Pinheiros', city: 'São Paulo', latitude: -23.5645, longitude: -46.6812, coverImageUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200', photos: ['https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200'], description: 'Cozinha vegetal sazonal e fermentados da casa.', hours: 'Ter–Dom · 12h–22h' },
  { id: 'p_023', name: 'Itaim Social', category: 'bar', cuisine: ['coqueteis', 'vinhos'], priceLevel: 4, rating: 4.3, reviewCount: 287, address: 'R. Joaquim Floriano, 250', neighborhood: 'Itaim Bibi', city: 'São Paulo', latitude: -23.5836, longitude: -46.6759, coverImageUrl: 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=1200', photos: ['https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=1200'], description: 'Drinks autorais e DJ nas sextas. Point do after office.', hours: 'Qua–Sáb · 18h–02h' },
];

const reviews = [
  { id: 'r_001', userId: 'u_002', placeId: 'p_001', overallRating: 5.0, foodRating: 5.0, serviceRating: 4.8, atmosphereRating: 5.0, pricePerPerson: 380, reviewText: 'Menu degustação que reconecta com o tempo certo das coisas. Cada prato é uma carta de amor à estação. Saí com vontade de voltar amanhã.', visitDate: '2026-05-22', companions: [{ id: 'u_003', name: 'Rafael Couto' }, { name: 'Camila' }], photos: ['https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200', 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200'], createdAt: '2026-05-23', likesCount: 28 },
  { id: 'r_002', userId: 'u_003', placeId: 'p_002', overallRating: 4.5, foodRating: 5.0, serviceRating: 4.0, atmosphereRating: 4.2, pricePerPerson: 150, reviewText: 'Panceta crocante que faz justiça à fama. O lugar é elétrico, esperem um pouco mas vale.', visitDate: '2026-05-18', companions: [{ id: 'u_005', name: 'Juliana Andrade' }], photos: ['https://images.unsplash.com/photo-1544025162-d76694265947?w=1200'], createdAt: '2026-05-19', likesCount: 16 },
  { id: 'r_003', userId: 'u_004', placeId: 'p_003', overallRating: 5.0, foodRating: 4.5, serviceRating: 5.0, atmosphereRating: 5.0, pricePerPerson: 120, reviewText: 'Um Negroni descansado em barril por 90 dias e jazz ao vivo. Ambiente perfeito.', visitDate: '2026-05-15', companions: [{ name: 'Pedro' }, { name: 'Aline' }], photos: ['https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=1200'], createdAt: '2026-05-16', likesCount: 41 },
  { id: 'r_004', userId: 'u_002', placeId: 'p_005', overallRating: 4.0, foodRating: 4.0, serviceRating: 4.5, atmosphereRating: 3.5, pricePerPerson: 95, reviewText: 'Drinks bem executados. Achei o ambiente um pouco apertado, mas a curadoria do menu compensa.', visitDate: '2026-05-10', companions: [], photos: [], createdAt: '2026-05-11', likesCount: 9 },
  { id: 'r_005', userId: 'u_005', placeId: 'p_010', overallRating: 4.5, foodRating: 4.5, serviceRating: 4.0, atmosphereRating: 5.0, pricePerPerson: 250, reviewText: 'Vista deslumbrante na hora do pôr do sol. A cozinha do Onildo continua incrível.', visitDate: '2026-05-08', companions: [{ id: 'u_002', name: 'Mariana Toledo' }], photos: ['https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200'], createdAt: '2026-05-09', likesCount: 22 },
  { id: 'r_006', userId: 'u_001', placeId: 'p_001', overallRating: 4.8, foodRating: 5.0, serviceRating: 4.6, atmosphereRating: 4.8, pricePerPerson: 360, reviewText: 'Difícil colocar em palavras. Cada prato com história e técnica. Voltarei.', visitDate: '2026-04-15', companions: [{ id: 'u_002', name: 'Mariana Toledo' }], photos: ['https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200'], createdAt: '2026-04-16', likesCount: 12 },
  { id: 'r_007', userId: 'u_001', placeId: 'p_012', overallRating: 4.5, foodRating: 4.8, serviceRating: 4.0, atmosphereRating: 4.2, pricePerPerson: 110, reviewText: 'Ramen quentinho num dia frio. Caldos profundos e ovo no ponto.', visitDate: '2026-04-02', companions: [{ name: 'Tito' }], photos: [], createdAt: '2026-04-03', likesCount: 8 },
  { id: 'r_008', userId: 'u_001', placeId: 'p_011', overallRating: 4.2, foodRating: 4.0, serviceRating: 4.5, atmosphereRating: 4.5, pricePerPerson: 140, reviewText: 'Curadoria de naturais excelente, ótimo para um sábado sem pressa.', visitDate: '2026-03-20', companions: [{ id: 'u_004', name: 'Beatriz Lara' }], photos: [], createdAt: '2026-03-21', likesCount: 5 },
];

// follower -> following
const follows: Array<[string, string]> = [
  ['u_001', 'u_002'], ['u_001', 'u_003'], ['u_001', 'u_004'], ['u_001', 'u_005'],
  ['u_002', 'u_001'], ['u_003', 'u_001'], ['u_004', 'u_001'], ['u_005', 'u_001'],
  ['u_002', 'u_003'], ['u_003', 'u_002'], ['u_004', 'u_005'],
];

const favorites: Array<[string, string]> = [
  ['u_001', 'p_001'], ['u_001', 'p_003'], ['u_001', 'p_012'], ['u_001', 'p_010'],
  ['u_002', 'p_004'], ['u_002', 'p_001'], ['u_003', 'p_002'], ['u_003', 'p_012'],
];

const savedPlaces: Array<{ userId: string; placeId: string; listType: any }> = [
  { userId: 'u_001', placeId: 'p_004', listType: 'want_to_go' },
  { userId: 'u_001', placeId: 'p_008', listType: 'want_to_go' },
  { userId: 'u_001', placeId: 'p_006', listType: 'want_to_go' },
  { userId: 'u_001', placeId: 'p_001', listType: 'favorites' },
  { userId: 'u_001', placeId: 'p_012', listType: 'favorites' },
  { userId: 'u_001', placeId: 'p_011', listType: 'visited' },
  { userId: 'u_001', placeId: 'p_007', listType: 'visited' },
];

const lists = [
  { id: 'l_001', userId: 'u_001', title: 'Jantar a dois', description: 'Lugares com luz baixa e cozinha caprichada para uma noite especial.', isPublic: true, placeIds: ['p_001', 'p_004', 'p_010', 'p_011'] },
  { id: 'l_002', userId: 'u_001', title: 'Drinks com a turma', description: 'Bares para começar ou terminar a noite.', isPublic: true, placeIds: ['p_003', 'p_005', 'p_007'] },
  { id: 'l_003', userId: 'u_001', title: 'Quero levar meus pais', description: undefined, isPublic: false, placeIds: ['p_002', 'p_008'] },
];

// coleções recomendadas (listas públicas de outros usuários)
const collections = [
  { id: 'c_001', userId: 'u_002', title: 'Os melhores japoneses de São Paulo', description: 'Do omakase ao ramen de balcão — a curadoria definitiva da cozinha japonesa na cidade.', coverImageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1200', likesCount: 248, placeIds: ['p_017', 'p_012', 'p_018'] },
  { id: 'c_002', userId: 'u_005', title: 'Cafés para trabalhar', description: 'Wi-fi bom, mesa larga e café que sustenta a tarde inteira.', coverImageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200', likesCount: 132, placeIds: ['p_009', 'p_022', 'p_006'] },
  { id: 'c_003', userId: 'u_004', title: 'Bares escondidos de Pinheiros', description: 'Portas discretas, drinks sérios e aquela sensação de descoberta.', coverImageUrl: 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=1200', likesCount: 187, placeIds: ['p_005', 'p_011'] },
  { id: 'c_004', userId: 'u_002', title: 'Italianos para date', description: 'Massa fresca, luz baixa e carta de vinhos para impressionar.', coverImageUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200', likesCount: 211, placeIds: ['p_015', 'p_016'] },
  { id: 'c_005', userId: 'u_002', title: 'Restaurantes para comemorações', description: 'Quando a ocasião pede algo memorável.', coverImageUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200', likesCount: 321, placeIds: ['p_001', 'p_004', 'p_010', 'p_008'] },
  { id: 'c_006', userId: 'u_005', title: 'Brasileiros que valem a viagem', description: 'Da Amazônia ao interior, sabores que contam histórias.', coverImageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=1200', likesCount: 176, placeIds: ['p_002', 'p_008', 'p_013'] },
];

const achievements = [
  { key: 'a_explorer_sp', title: 'Explorador de São Paulo', description: 'Visite lugares diferentes pela cidade.', icon: '🧭', targetProgress: 20, category: 'exploration', currentProgress: 12, isUnlocked: false },
  { key: 'a_bar_critic', title: 'Crítico de Bares', description: 'Avalie bares pela cidade.', icon: '🍸', targetProgress: 10, category: 'bars', currentProgress: 6, isUnlocked: false },
  { key: 'a_japanese_expert', title: 'Especialista em Japonês', description: 'Avalie restaurantes japoneses.', icon: '🍣', targetProgress: 8, category: 'cuisine', currentProgress: 4, isUnlocked: false },
  { key: 'a_top_reviewer', title: 'Top Reviewer', description: 'Publique reviews na comunidade.', icon: '⭐', targetProgress: 30, category: 'reviews', currentProgress: 18, isUnlocked: false },
  { key: 'a_consistent_gourmet', title: 'Gourmet Consistente', description: 'Publique reviews por meses seguidos.', icon: '📅', targetProgress: 5, category: 'consistency', currentProgress: 3, isUnlocked: false },
  { key: 'a_first_review', title: 'Primeira Mordida', description: 'Publique seu primeiro review.', icon: '🍽️', targetProgress: 1, category: 'reviews', currentProgress: 1, isUnlocked: true, unlockedAt: '2025-03-14' },
  { key: 'a_early_adopter', title: 'Membro Fundador', description: 'Está no noma desde o lançamento.', icon: '🌱', targetProgress: 1, category: 'consistency', currentProgress: 1, isUnlocked: true, unlockedAt: '2025-03-12' },
  { key: 'a_wine_lover', title: 'Apreciador de Vinhos', description: 'Avalie wine bars da cidade.', icon: '🍷', targetProgress: 5, category: 'bars', currentProgress: 5, isUnlocked: true, unlockedAt: '2026-03-21' },
  { key: 'a_neighborhood_hopper', title: 'Andarilho dos Bairros', description: 'Avalie lugares em bairros diferentes.', icon: '📍', targetProgress: 12, category: 'exploration', currentProgress: 7, isUnlocked: false },
  { key: 'a_brazilian_soul', title: 'Alma Brasileira', description: 'Avalie restaurantes de cozinha brasileira.', icon: '🇧🇷', targetProgress: 15, category: 'cuisine', currentProgress: 9, isUnlocked: false },
];

const categories = [
  { slug: 'japones', name: 'Japonês', emoji: '🍣', imageUrl: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=800', cuisines: ['japonesa', 'asiatica'], categories: [] },
  { slug: 'italiano', name: 'Italiano', emoji: '🍝', imageUrl: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=800', cuisines: ['italiana'], categories: [] },
  { slug: 'brasileiro', name: 'Brasileiro', emoji: '🇧🇷', imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800', cuisines: ['brasileira'], categories: [] },
  { slug: 'frances', name: 'Francês', emoji: '🥐', imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800', cuisines: ['francesa'], categories: [] },
  { slug: 'arabe', name: 'Árabe', emoji: '🧆', imageUrl: 'https://images.unsplash.com/photo-1633436375153-d7045cb93e38?w=800', cuisines: ['mediterranea'], categories: [] },
  { slug: 'mexicano', name: 'Mexicano', emoji: '🌮', imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800', cuisines: ['mexicana'], categories: [] },
  { slug: 'pizza', name: 'Pizza', emoji: '🍕', imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800', cuisines: ['italiana'], categories: [] },
  { slug: 'burger', name: 'Burger', emoji: '🍔', imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800', cuisines: ['cervejaria', 'brasileira'], categories: [] },
  { slug: 'cafe', name: 'Café', emoji: '☕️', imageUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800', cuisines: [], categories: ['cafe', 'bakery'] },
  { slug: 'bar', name: 'Bar', emoji: '🍸', imageUrl: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800', cuisines: ['coqueteis', 'cervejaria', 'vinhos'], categories: ['bar', 'wine_bar', 'speakeasy'] },
  { slug: 'brunch', name: 'Brunch', emoji: '🥞', imageUrl: 'https://images.unsplash.com/photo-1533920379810-6bedac961555?w=800', cuisines: [], categories: ['cafe', 'bakery'] },
  { slug: 'vegetariano', name: 'Vegetariano', emoji: '🥗', imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800', cuisines: ['vegetariana', 'mediterranea'], categories: [] },
  { slug: 'sobremesa', name: 'Sobremesa', emoji: '🍰', imageUrl: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=800', cuisines: [], categories: ['bakery'] },
];

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------

function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return Number((nums.reduce((s, n) => s + n, 0) / nums.length).toFixed(2));
}

async function main() {
  console.log('🌱 Limpando base...');
  await prisma.userAchievement.deleteMany();
  await prisma.achievement.deleteMany();
  await prisma.listPlace.deleteMany();
  await prisma.list.deleteMany();
  await prisma.reviewLike.deleteMany();
  await prisma.review.deleteMany();
  await prisma.favoritePlace.deleteMany();
  await prisma.savedPlace.deleteMany();
  await prisma.userFollow.deleteMany();
  await prisma.category.deleteMany();
  await prisma.place.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

  console.log('👤 Criando usuários...');
  for (const u of users) {
    await prisma.user.create({ data: { ...u, passwordHash } });
  }

  console.log('📍 Criando lugares...');
  for (const p of places) {
    const { rating, reviewCount, ...rest } = p;
    await prisma.place.create({
      data: {
        ...rest,
        // Alimenta a busca local tolerante a acento (veja src/places/normalize).
        normalizedName: normalizeName(rest.name),
        aliases: buildAliases(rest.name),
        // O seed já vem com foto curada — é capa administrativa, não fallback.
        coverImageType: rest.coverImageUrl ? 'noma_admin' : 'fallback',
        totalReviews: reviewCount,
        averageOverallRating: rating,
      },
    });
  }

  console.log('📝 Criando reviews...');
  for (const r of reviews) {
    await prisma.review.create({
      data: {
        id: r.id,
        userId: r.userId,
        placeId: r.placeId,
        overallRating: r.overallRating,
        foodRating: r.foodRating,
        serviceRating: r.serviceRating,
        atmosphereRating: r.atmosphereRating,
        pricePerPerson: r.pricePerPerson,
        reviewText: r.reviewText,
        visitDate: new Date(r.visitDate),
        companions: r.companions as Prisma.InputJsonValue,
        photos: r.photos,
        likesCount: r.likesCount,
        createdAt: new Date(r.createdAt),
      },
    });
  }

  console.log('🔢 Recalculando agregados dos lugares...');
  for (const p of places) {
    const placeReviews = reviews.filter((r) => r.placeId === p.id);
    const seedHash = p.id.split('').reduce((s, c) => s + c.charCodeAt(0), 0);
    const priceByLevel = [0, 40, 90, 170, 300][p.priceLevel] ?? 120;
    const fill = (v: number, offset: number) => {
      if (v > 0) return v;
      const jitter = (((seedHash + offset) % 5) - 2) / 10;
      return Number(Math.min(5, Math.max(3.5, p.rating + jitter)).toFixed(1));
    };
    const overall = avg(placeReviews.map((r) => r.overallRating)) || p.rating;
    await prisma.place.update({
      where: { id: p.id },
      data: {
        averageOverallRating: overall,
        averageFoodRating: fill(avg(placeReviews.map((r) => r.foodRating)), 1),
        averageServiceRating: fill(avg(placeReviews.map((r) => r.serviceRating)), 2),
        averageAtmosphereRating: fill(avg(placeReviews.map((r) => r.atmosphereRating)), 3),
        averagePricePerPerson: Math.round(avg(placeReviews.map((r) => r.pricePerPerson)) || priceByLevel),
        totalReviews: p.reviewCount,
        totalVisits: Math.round(p.reviewCount * (1.4 + (seedHash % 7) * 0.1)),
      },
    });
  }

  console.log('🤝 Criando follows...');
  for (const [followerId, followingId] of follows) {
    await prisma.userFollow.create({ data: { followerId, followingId } });
  }

  console.log('❤️  Criando favoritos...');
  for (const [userId, placeId] of favorites) {
    await prisma.favoritePlace.create({ data: { userId, placeId } });
  }

  console.log('🔖 Criando lugares salvos...');
  for (const s of savedPlaces) {
    await prisma.savedPlace.create({ data: s });
  }

  console.log('📋 Criando listas...');
  for (const l of lists) {
    await prisma.list.create({
      data: {
        id: l.id,
        userId: l.userId,
        title: l.title,
        description: l.description,
        isPublic: l.isPublic,
        places: {
          create: l.placeIds.map((placeId, index) => ({ placeId, position: index })),
        },
      },
    });
  }

  console.log('🌟 Criando coleções recomendadas...');
  for (const c of collections) {
    await prisma.list.create({
      data: {
        id: c.id,
        userId: c.userId,
        title: c.title,
        description: c.description,
        coverImageUrl: c.coverImageUrl,
        isPublic: true,
        likesCount: c.likesCount,
        places: {
          create: c.placeIds.map((placeId, index) => ({ placeId, position: index })),
        },
      },
    });
  }

  console.log('🏆 Criando conquistas...');
  for (const a of achievements) {
    const created = await prisma.achievement.create({
      data: {
        key: a.key,
        title: a.title,
        description: a.description,
        icon: a.icon,
        targetProgress: a.targetProgress,
        category: a.category as any,
      },
    });
    // progresso para o usuário atual (u_001)
    await prisma.userAchievement.create({
      data: {
        userId: 'u_001',
        achievementId: created.id,
        currentProgress: a.currentProgress,
        isUnlocked: a.isUnlocked,
        unlockedAt: a.unlockedAt ? new Date(a.unlockedAt) : null,
      },
    });
  }

  console.log('🍽️  Criando categorias...');
  for (const c of categories) {
    await prisma.category.create({
      data: {
        slug: c.slug,
        name: c.name,
        emoji: c.emoji,
        imageUrl: c.imageUrl,
        cuisines: c.cuisines as any,
        categories: c.categories as any,
      },
    });
  }

  console.log('✅ Seed concluído!');
  console.log(`   Login de teste: felipe@noma.app / ${DEFAULT_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
