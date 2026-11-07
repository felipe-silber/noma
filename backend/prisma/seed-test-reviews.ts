/**
 * Semeia avaliações variadas para o usuário `teste`.
 *
 * Serve para ter o app povoado em desenvolvimento: as telas de feed, perfil e
 * lugar só mostram o que realmente têm, e com uma base quase vazia não dá para
 * ver como um review longo quebra, como fica um sem texto, ou como a lista de
 * acompanhantes se comporta. Por isso o conjunto é propositalmente desigual —
 * com texto e sem, com gente marcada e sem, com foto e sem.
 *
 * É aditivo e repetível: pula qualquer lugar que o usuário já avaliou, então
 * rodar duas vezes não duplica nada. Nada é apagado em nenhum caminho.
 *
 *   npm run db:seed:test-reviews
 */
import { Amenity, Prisma, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const TESTE_USERNAME = 'teste';

/** Dias atrás → data da visita, para o feed não nascer todo no mesmo instante. */
function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(20, 30, 0, 0);
  return d;
}

type Draft = {
  overallRating: number;
  foodRating: number;
  serviceRating: number;
  atmosphereRating: number;
  pricePerPerson: number;
  reviewText: string | null;
  visitDate: Date;
  companions: { id?: string; name: string }[];
  photos: string[];
  amenities: Amenity[];
  /** Preferência de categoria ao escolher o lugar. */
  prefer?: 'bar' | 'cafe' | 'restaurant';
};

const UNSPLASH = (id: string) => `https://images.unsplash.com/${id}?w=1200`;

/**
 * Os rascunhos, do mais recente ao mais antigo. Cada um existe para cobrir um
 * caso que a interface precisa aguentar.
 */
const DRAFTS: Draft[] = [
  {
    // Texto longo, foto, gente marcada: o caso "cheio".
    overallRating: 4.5, foodRating: 5, serviceRating: 4.5, atmosphereRating: 4,
    pricePerPerson: 120,
    reviewText:
      'Memorável do início ao fim. A cozinha acerta a mão no ponto das carnes e o ' +
      'couvert já entrega o tom da casa. Voltamos na semana seguinte só pela entrada. ' +
      'Reservem com antecedência, porque enche rápido na sexta.',
    visitDate: daysAgo(2),
    companions: [],
    photos: [UNSPLASH('photo-1414235077428-338989a2e8c0'), UNSPLASH('photo-1555396273-367ea4eb4db5')],
    amenities: [Amenity.reservas, Amenity.cartao, Amenity.ar_condicionado],
    prefer: 'restaurant',
  },
  {
    // Sem texto nenhum: só as notas.
    overallRating: 4, foodRating: 4, serviceRating: 4, atmosphereRating: 4,
    pricePerPerson: 65,
    reviewText: null,
    visitDate: daysAgo(5),
    companions: [],
    photos: [],
    amenities: [Amenity.cartao],
    prefer: 'restaurant',
  },
  {
    // Curto, com duas pessoas marcadas como convidadas (sem conta na noma).
    overallRating: 5, foodRating: 5, serviceRating: 5, atmosphereRating: 4.5,
    pricePerPerson: 90,
    reviewText: 'Melhor noite do mês. Drinks autorais excelentes e trilha sonora no ponto.',
    visitDate: daysAgo(9),
    companions: [{ name: 'Marina' }, { name: 'Rafa' }],
    photos: [UNSPLASH('photo-1514362545857-3bc16c4c7d1b')],
    amenities: [Amenity.musica_ao_vivo, Amenity.area_externa, Amenity.cartao],
    prefer: 'bar',
  },
  {
    // Nota baixa, texto crítico, sem foto: a interface não pode só saber elogiar.
    overallRating: 2.5, foodRating: 2, serviceRating: 3, atmosphereRating: 3.5,
    pricePerPerson: 45,
    reviewText:
      'O ambiente é agradável e o atendimento tentou, mas a comida chegou fria e ' +
      'demorou quase quarenta minutos. Talvez tenha sido um dia ruim.',
    visitDate: daysAgo(14),
    companions: [],
    photos: [],
    amenities: [Amenity.wifi],
    prefer: 'restaurant',
  },
  {
    // Café da manhã, sem texto, com uma pessoa marcada.
    overallRating: 4.5, foodRating: 4.5, serviceRating: 4.5, atmosphereRating: 5,
    pricePerPerson: 38,
    reviewText: null,
    visitDate: daysAgo(18),
    companions: [{ name: 'Bia' }],
    photos: [UNSPLASH('photo-1501339847302-ac426a4a7cbb')],
    amenities: [Amenity.wifi, Amenity.vegetariano, Amenity.pet_friendly],
    prefer: 'cafe',
  },
  {
    // Meia estrela no total, para exercitar o render de meia estrela.
    overallRating: 3.5, foodRating: 3.5, serviceRating: 3, atmosphereRating: 4,
    pricePerPerson: 55,
    reviewText: 'Bom para um almoço rápido. Nada memorável, mas resolve bem.',
    visitDate: daysAgo(23),
    companions: [],
    photos: [],
    amenities: [Amenity.vale_refeicao, Amenity.cartao, Amenity.delivery],
    prefer: 'restaurant',
  },
  {
    // Texto muito longo: teste de quebra e de "ler mais".
    overallRating: 5, foodRating: 5, serviceRating: 4.5, atmosphereRating: 5,
    pricePerPerson: 180,
    reviewText:
      'Fomos comemorar e a casa entendeu a ocasião sem a gente precisar avisar. ' +
      'O menu degustação tem sete tempos e nenhum deles é enchimento — o terceiro, ' +
      'um peixe curado com cítricos, seria sozinho motivo para voltar. A harmonização ' +
      'é cobrada à parte e vale cada centavo: o sommelier explica sem soar professoral ' +
      'e acerta em cheio no tinto do penúltimo prato. Serviço atencioso e discreto, ' +
      'daqueles que aparecem exatamente quando você precisa e somem no resto do tempo. ' +
      'Única ressalva: o salão é barulhento quando lota, e conversa a quatro fica difícil ' +
      'depois das nove.',
    visitDate: daysAgo(31),
    companions: [{ name: 'Helena' }, { name: 'Caio' }, { name: 'Lu' }],
    photos: [
      UNSPLASH('photo-1517248135467-4c7edcad34c4'),
      UNSPLASH('photo-1551218808-94e220e084d2'),
      UNSPLASH('photo-1559339352-11d035aa65de'),
    ],
    amenities: [Amenity.reservas, Amenity.ar_condicionado, Amenity.cartao, Amenity.acessivel],
    prefer: 'restaurant',
  },
  {
    // Bar simples, sem foto nem marcação, texto de uma linha.
    overallRating: 4, foodRating: 3.5, serviceRating: 4, atmosphereRating: 4.5,
    pricePerPerson: 50,
    reviewText: 'Boteco honesto, chope gelado e petisco generoso.',
    visitDate: daysAgo(40),
    companions: [],
    photos: [],
    amenities: [Amenity.area_externa, Amenity.cartao],
    prefer: 'bar',
  },
];

async function main() {
  const user = await prisma.user.findUnique({
    where: { username: TESTE_USERNAME },
    select: { id: true, username: true },
  });
  if (!user) throw new Error(`Usuário "${TESTE_USERNAME}" não encontrado.`);

  // Lugares que ele já avaliou ficam de fora, para a seed poder rodar de novo.
  const already = await prisma.review.findMany({
    where: { userId: user.id },
    select: { placeId: true },
  });
  const skip = new Set(already.map((r) => r.placeId));
  console.log(`Usuário ${user.username} (${user.id}) — ${skip.size} avaliação(ões) já existente(s).`);

  // Um lugar por rascunho, respeitando a categoria pedida e sem repetir.
  //
  // A base vem de importações de mapa, então há muito nome quebrado ("1/14
  // Burger Street", nomes entre aspas, só números). Ordenar por nome traz
  // justamente esses primeiro, então o filtro exige um nome apresentável —
  // começa com letra, tamanho de nome de verdade — e a ordem é pelo hash do id,
  // que é estável entre execuções sem ser alfabética.
  const chosen = new Map<string, { id: string; name: string }>();
  for (const draft of DRAFTS) {
    const excluded = [...skip, ...chosen.keys()];
    const candidates = await prisma.$queryRawUnsafe<{ id: string; name: string; neighborhood: string }[]>(
      `SELECT id, name, neighborhood
         FROM "Place"
        WHERE name ~ '^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9 ''&.-]{5,39}$'
          AND category::text = $1
          AND NOT (id = ANY($2::text[]))
        ORDER BY md5(id)
        LIMIT 1`,
      draft.prefer ?? 'restaurant',
      excluded,
    );
    const place = candidates[0];
    if (!place) {
      console.warn('  · sem lugar disponível para este rascunho, pulando.');
      continue;
    }
    chosen.set(place.id, place);

    await prisma.review.create({
      data: {
        userId: user.id,
        placeId: place.id,
        overallRating: draft.overallRating,
        foodRating: draft.foodRating,
        serviceRating: draft.serviceRating,
        atmosphereRating: draft.atmosphereRating,
        pricePerPerson: draft.pricePerPerson,
        reviewText: draft.reviewText,
        visitDate: draft.visitDate,
        companions: draft.companions as unknown as Prisma.InputJsonValue,
        photos: draft.photos,
        amenities: draft.amenities,
        createdAt: draft.visitDate,
      },
    });

    const marks: string[] = [];
    marks.push(draft.reviewText ? 'com texto' : 'sem texto');
    marks.push(draft.companions.length ? `${draft.companions.length} marcado(s)` : 'sem marcados');
    marks.push(draft.photos.length ? `${draft.photos.length} foto(s)` : 'sem foto');
    console.log(`  ✓ ${place.name} — ${draft.overallRating} (${marks.join(', ')})`);
  }

  // As médias do lugar são colunas, não cálculo em tempo de leitura: sem isto,
  // a nota continuaria zerada nas listas e na página do lugar.
  for (const place of chosen.values()) {
    await recomputePlaceAggregates(place.id);
  }

  console.log(`\nPronto: ${chosen.size} avaliação(ões) criada(s).`);
  console.log(`Total do usuário: ${await prisma.review.count({ where: { userId: user.id } })}`);
}

/** Mesma conta de `src/places/place-aggregates.ts`, sem depender do Nest. */
async function recomputePlaceAggregates(placeId: string) {
  const reviews = await prisma.review.findMany({
    where: { placeId },
    select: {
      overallRating: true,
      foodRating: true,
      serviceRating: true,
      atmosphereRating: true,
      pricePerPerson: true,
      amenities: true,
    },
  });

  const count = reviews.length;
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const avg = (key: 'overallRating' | 'foodRating' | 'serviceRating' | 'atmosphereRating' | 'pricePerPerson') =>
    count > 0 ? round2(reviews.reduce((s, r) => s + r[key], 0) / count) : 0;

  const answered = reviews.filter((r) => r.amenities.length > 0);
  const tally = new Map<Amenity, number>();
  for (const review of answered) {
    for (const amenity of review.amenities) tally.set(amenity, (tally.get(amenity) ?? 0) + 1);
  }
  const threshold = Math.max(1, Math.ceil(answered.length / 3));
  const amenities = [...tally.entries()].filter(([, n]) => n >= threshold).map(([a]) => a);

  await prisma.place.update({
    where: { id: placeId },
    data: {
      totalReviews: count,
      averageOverallRating: avg('overallRating'),
      averageFoodRating: avg('foodRating'),
      averageServiceRating: avg('serviceRating'),
      averageAtmosphereRating: avg('atmosphereRating'),
      averagePricePerPerson: Math.round(avg('pricePerPerson')),
      amenities,
    },
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
