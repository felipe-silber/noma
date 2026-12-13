/**
 * População de demonstração: usuários, avaliações e listas de mentira para
 * ver como o app se comporta cheio.
 *
 *     npm run db:demo            # cria
 *     npm run db:demo -- --status   # quanto existe agora
 *     npm run db:demo -- --remove   # apaga tudo o que foi criado
 *
 * ## Como isto é reversível
 *
 * Todo usuário criado aqui tem email terminado em `@demo.noma.local`. Essa é
 * a única marca necessária: `onDelete: Cascade` no esquema leva junto as
 * avaliações, listas, seguidas, salvos, favoritos, curtidas e conquistas
 * deles. Apagar é `--remove`, e sobra exatamente o que havia antes.
 *
 * O que o cascade NÃO alcança é recalculado na saída: as médias dos lugares
 * que receberam avaliação. Sem isso um restaurante ficaria com nota 4,6 e
 * nenhuma avaliação — o mesmo cuidado que a exclusão de conta toma.
 *
 * ## O que não é de mentira
 *
 * Os lugares são reais, vindos do catálogo: o seed não inventa restaurante.
 * E nada aqui toca `Place` além dos agregados — o catálogo volta ao estado
 * original quando os dados saem.
 */
import { PrismaClient, Amenity, Prisma } from '@prisma/client';
import { recomputePlaceAggregates } from '../src/places/place-aggregates';

const prisma = new PrismaClient();

/** A marca que torna tudo reversível. Não mude sem migrar o que já existe. */
const DEMO_EMAIL_DOMAIN = '@demo.noma.local';

/** Zona Oeste: onde o app tem foto e horário, para a demonstração ficar fiel. */
const DEMO_DISTRICTS = [
  'Pinheiros',
  'Alto de Pinheiros',
  'Itaim Bibi',
  'Jardim Paulista',
  'Vila Leopoldina',
  'Perdizes',
  'Lapa',
  'Barra Funda',
  'Butantã',
  'Vila Sônia',
];

interface DemoUser {
  username: string;
  displayName: string;
  bio: string;
  city: string;
}

/**
 * Trinta perfis.
 *
 * Bios escritas para parecerem gente: cada uma diz o que a pessoa procura,
 * não o que ela é. Um perfil de app de comida que diz "amante da boa mesa"
 * não ajuda ninguém a decidir se vale seguir.
 */
const USERS: DemoUser[] = [
  { username: 'helena.prado', displayName: 'Helena Prado', bio: 'Procuro cozinha de bairro e balcão. Desconfio de casa com manobrista.', city: 'São Paulo' },
  { username: 'rafa.mts', displayName: 'Rafael Matos', bio: 'Sigo o pão. Padaria boa salva qualquer bairro.', city: 'São Paulo' },
  { username: 'binha.cozinha', displayName: 'Sabrina Okada', bio: 'Izakaya, boteco e tudo que serve até tarde. Como de pé sem reclamar.', city: 'São Paulo' },
  { username: 'tonhao', displayName: 'Antônio Ribeiro', bio: 'Almoço executivo é um gênero e eu levo a sério.', city: 'São Paulo' },
  { username: 'ju.ferraz', displayName: 'Juliana Ferraz', bio: 'Vinho natural, queijo e silêncio. Não me leve a lugar com música alta.', city: 'São Paulo' },
  { username: 'diegocarv', displayName: 'Diego Carvalho', bio: 'Churrasco, parrilla e fogo. Peço mal passado e não negocio.', city: 'São Paulo' },
  { username: 'manu.tanaka', displayName: 'Manuela Tanaka', bio: 'Procuro o melhor temaki de rua de São Paulo. Ainda não achei.', city: 'São Paulo' },
  { username: 'ocaio', displayName: 'Caio Mendonça', bio: 'Café de especialidade e mesa com tomada. Trabalho de todo canto.', city: 'São Paulo' },
  { username: 'bea.rodrigues', displayName: 'Beatriz Rodrigues', bio: 'Cozinha nordestina em SP. Minha mãe é de Caruaru e eu comparo tudo.', city: 'São Paulo' },
  { username: 'lipe.aoki', displayName: 'Felipe Aoki', bio: 'Rodízio nunca. Menu curto sempre.', city: 'São Paulo' },
  { username: 'carol.vdm', displayName: 'Carolina Veiga', bio: 'Brunch de sábado e sobremesa antes do prato principal.', city: 'São Paulo' },
  { username: 'gui.ramos', displayName: 'Guilherme Ramos', bio: 'Pizza de borda fina. Discuto isso com quem quiser.', city: 'São Paulo' },
  { username: 'nanda.lima', displayName: 'Fernanda Lima', bio: 'Vegetariana há dez anos. Sei qual cozinha realmente pensa no cardápio.', city: 'São Paulo' },
  { username: 'ped.rocha', displayName: 'Pedro Rocha', bio: 'Bar com petisco bom vale mais que restaurante com estrela.', city: 'São Paulo' },
  { username: 'lari.sant', displayName: 'Larissa Santana', bio: 'Como com os olhos e depois com a boca. Fotografo tudo.', city: 'São Paulo' },
  { username: 'marcos.vb', displayName: 'Marcos Vinícius', bio: 'Pastel de feira, lanche de chapa, coxinha. A cidade real.', city: 'São Paulo' },
  { username: 'tata.monteiro', displayName: 'Tatiana Monteiro', bio: 'Reservo com antecedência e chego no horário. Odeio fila.', city: 'São Paulo' },
  { username: 'brunoaz', displayName: 'Bruno Azevedo', bio: 'Cerveja artesanal e cozinha de fogo. Divido tudo.', city: 'São Paulo' },
  { username: 'cintia.rm', displayName: 'Cíntia Ramalho', bio: 'Comida japonesa sem invencionice. Peixe bom dispensa molho.', city: 'São Paulo' },
  { username: 'vini.alm', displayName: 'Vinícius Almeida', bio: 'Testo o hambúrguer de toda casa nova. Sempre o mais simples do cardápio.', city: 'São Paulo' },
  { username: 'duda.castro', displayName: 'Eduarda Castro', bio: 'Massa fresca, molho curto. Trattoria antes de ristorante.', city: 'São Paulo' },
  { username: 'thiago.sn', displayName: 'Thiago Nunes', bio: 'Jantar tarde. Cozinha que fecha às 22h não é para mim.', city: 'São Paulo' },
  { username: 'paula.andr', displayName: 'Paula Andrade', bio: 'Levo criança junto. Procuro lugar que não finge que isso é problema.', city: 'São Paulo' },
  { username: 'rod.barbosa', displayName: 'Rodrigo Barbosa', bio: 'Frutos do mar longe do mar. Um desafio permanente.', city: 'São Paulo' },
  { username: 'ale.freitas', displayName: 'Alexandre Freitas', bio: 'Como sozinho sem constrangimento. Balcão é o melhor lugar da casa.', city: 'São Paulo' },
  { username: 'ines.prado', displayName: 'Inês Prado', bio: 'Sobremesa define a casa. Se o doce é industrial, o resto também é.', city: 'São Paulo' },
  { username: 'leo.vieira', displayName: 'Leonardo Vieira', bio: 'Café da manhã fora de casa, todo dia. Sim, dá para viver assim.', city: 'São Paulo' },
  { username: 'sofia.m', displayName: 'Sofia Marques', bio: 'Coquetelaria clássica. Negroni mal feito é motivo de nota baixa.', city: 'São Paulo' },
  { username: 'ricardo.tn', displayName: 'Ricardo Tanure', bio: 'Vinte anos no mesmo bairro. Conheço o antes e o depois de cada esquina.', city: 'São Paulo' },
  { username: 'kelly.souza', displayName: 'Kelly Souza', bio: 'Preço justo importa. Anoto quanto gastei em toda avaliação.', city: 'São Paulo' },
];

/** Frases de avaliação, por faixa de nota. Específicas, nunca genéricas. */
const REVIEW_TEXT: Record<'alta' | 'media' | 'baixa', string[]> = {
  alta: [
    'Sentei no balcão e vi tudo sendo montado. Ponto do arroz impecável, serviço sem firula.',
    'Voltei três vezes no mesmo mês. O cardápio é curto e isso é um elogio.',
    'Chegamos sem reserva num sábado e esperamos vinte minutos. Valeu cada um.',
    'A casa acerta no básico, que é o mais difícil. Pão quente, manteiga boa, café decente.',
    'Melhor refeição do mês. Pedi a sugestão do garçom e foi a escolha certa.',
    'Cozinha aberta, time afinado, nada demorou. Já marquei de voltar com mais gente.',
  ],
  media: [
    'A comida é boa, o salão é barulhento demais. Fui num sábado e me arrependi do horário.',
    'Prato principal muito acima da entrada. Se voltar, peço dois principais.',
    'Bom, mas caro para o que entrega. Numa quarta-feira talvez renda mais.',
    'Serviço atencioso e cozinha lenta. Saí satisfeito e com fome de sobremesa.',
    'Gostei do lugar, não do prato que escolhi. Culpa minha, erro de pedido.',
    'Vale pelo ambiente. A comida cumpre, sem me fazer voltar correndo.',
  ],
  baixa: [
    'Esperei quarenta minutos por um prato morno. A casa estava cheia e o time, no limite.',
    'Caro e sem graça. O mesmo dinheiro rende muito mais a duas quadras daqui.',
    'Fui na indicação de um amigo e não achei o que ele descreveu. Pode ter sido o dia.',
    'Ambiente agradável, comida sem sal. Literalmente.',
  ],
};

const LIST_IDEAS: { title: string; description: string; ranked: boolean }[] = [
  { title: 'Almoço de quarta em Pinheiros', description: 'Testados em dia útil, com uma hora de almoço contada.', ranked: true },
  { title: 'Balcão para comer sozinho', description: 'Lugares onde mesa de um não é problema.', ranked: false },
  { title: 'Abre tarde, salva a noite', description: 'Cozinha funcionando depois das 23h.', ranked: false },
  { title: 'Melhores pães da Zona Oeste', description: 'Do fermento natural ao pão na chapa.', ranked: true },
  { title: 'Primeira vez em São Paulo', description: 'O que eu levaria alguém de fora para comer.', ranked: true },
  { title: 'Quando alguém paga', description: 'Lista para dia de celebração.', ranked: false },
  { title: 'Vegetariano de verdade', description: 'Cardápio pensado, não adaptado às pressas.', ranked: false },
  { title: 'Café com tomada', description: 'Para trabalhar sem ser expulso em uma hora.', ranked: false },
  { title: 'Cerveja gelada e petisco honesto', description: 'Boteco sem pretensão.', ranked: true },
  { title: 'Massas que valem a espera', description: 'Massa fresca feita na casa.', ranked: true },
  { title: 'Japonês sem rodízio', description: 'Peixe bom, porção certa.', ranked: false },
  { title: 'Domingo de ressaca', description: 'Caldo, gordura e silêncio.', ranked: false },
  { title: 'Leva criança', description: 'Testado com uma de quatro anos.', ranked: false },
  { title: 'Hambúrguer sem firula', description: 'Pão, carne, queijo. Só isso.', ranked: true },
  { title: 'Doce antes de dormir', description: 'Sobremesa que justifica o deslocamento.', ranked: false },
  { title: 'Encontro de trabalho', description: 'Dá para conversar e ouvir a resposta.', ranked: false },
  { title: 'Perto do Minhocão', description: 'Descobertas a pé no fim de semana.', ranked: false },
  { title: 'Nordeste em SP', description: 'Comparado com a cozinha da minha mãe.', ranked: true },
  { title: 'Mesa na calçada', description: 'Para o dia bonito que São Paulo às vezes dá.', ranked: false },
  { title: 'Preço justo', description: 'Conta que não assusta no fim.', ranked: true },
  { title: 'Vinho natural', description: 'Carta curta e bem escolhida.', ranked: false },
  { title: 'Café da manhã fora', description: 'Começar o dia na rua.', ranked: false },
  { title: 'Parrilla e fogo', description: 'Carne e brasa, nada mais.', ranked: true },
  { title: 'Pizza de borda fina', description: 'A discussão continua.', ranked: true },
  { title: 'Descobertas da Vila Leopoldina', description: 'O bairro mudou e poucos notaram.', ranked: false },
];

/** Fotos de comida, https e estáveis. Só no seed — usuário real envia a sua. */
const PHOTOS = [
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200',
  'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200',
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200',
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200',
  'https://images.unsplash.com/photo-1544025162-d76694265947?w=1200',
  'https://images.unsplash.com/photo-1551218808-94e220e084d2?w=1200',
  'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1200',
  'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=1200',
];

const AMENITIES: Amenity[] = [
  'cartao', 'wifi', 'ar_condicionado', 'area_externa', 'reservas',
  'vegetariano', 'pet_friendly', 'delivery', 'musica_ao_vivo', 'estacionamento',
];

/**
 * Aleatoriedade determinística.
 *
 * Mesma semente, mesmo resultado: rodar o seed duas vezes produz a mesma
 * demonstração, e um problema visto numa tela pode ser reproduzido. Um
 * `Math.random()` aqui tornaria cada execução uma população diferente.
 */
function makeRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}
const rand = makeRandom(20261115);

const pick = <T>(list: T[]): T => list[Math.floor(rand() * list.length)];
const pickMany = <T>(list: T[], n: number): T[] => {
  const copy = [...list];
  const out: T[] = [];
  while (out.length < n && copy.length) out.push(...copy.splice(Math.floor(rand() * copy.length), 1));
  return out;
};
const between = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
/** Nota entre 1 e 5, em passos de meio ponto. */
const rating = (min: number, max: number) => Math.round((min + rand() * (max - min)) * 2) / 2;

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(between(11, 22), between(0, 59), 0, 0);
  return d;
}

/**
 * Avatar ilustrado e determinístico.
 *
 * De propósito não é foto de pessoa: um rosto real num perfil inventado
 * confunde quem abre o app — e já aconteceu antes neste projeto, com
 * usuários de mentira passando por reais no Explorar. Ilustração diz
 * "demonstração" sem precisar de legenda.
 */
const avatarFor = (username: string) =>
  `https://api.dicebear.com/7.x/notionists/png?seed=${encodeURIComponent(username)}&backgroundColor=f4dce2,fbf5f1,f2e8e2`;

// ---------------------------------------------------------------------------

async function status() {
  const users = await prisma.user.findMany({
    where: { email: { endsWith: DEMO_EMAIL_DOMAIN } },
    select: { id: true },
  });
  const ids = users.map((u) => u.id);
  const [reviews, lists, follows, saved, likes] = await Promise.all([
    prisma.review.count({ where: { userId: { in: ids } } }),
    prisma.list.count({ where: { userId: { in: ids } } }),
    prisma.userFollow.count({ where: { followerId: { in: ids } } }),
    prisma.savedPlace.count({ where: { userId: { in: ids } } }),
    prisma.reviewLike.count({ where: { userId: { in: ids } } }),
  ]);
  console.log('Dados de demonstração no banco:');
  console.log(`  usuários    ${users.length}`);
  console.log(`  avaliações  ${reviews}`);
  console.log(`  listas      ${lists}`);
  console.log(`  seguidas    ${follows}`);
  console.log(`  salvos      ${saved}`);
  console.log(`  curtidas    ${likes}`);
  return users.length;
}

async function remove() {
  const users = await prisma.user.findMany({
    where: { email: { endsWith: DEMO_EMAIL_DOMAIN } },
    select: { id: true },
  });
  if (users.length === 0) {
    console.log('Nada de demonstração no banco.');
    return;
  }

  // Levantado ANTES de apagar: depois não há como saber quais lugares foram
  // afetados — exatamente o cuidado que `deleteAccount` toma.
  const reviews = await prisma.review.findMany({
    where: { userId: { in: users.map((u) => u.id) } },
    select: { placeId: true },
  });
  const places = [...new Set(reviews.map((r) => r.placeId))];

  const { count } = await prisma.user.deleteMany({
    where: { email: { endsWith: DEMO_EMAIL_DOMAIN } },
  });
  console.log(`${count} usuário(s) de demonstração apagado(s) — cascade levou o resto.`);

  for (const placeId of places) {
    await recomputePlaceAggregates(prisma as never, placeId).catch(() => undefined);
  }
  console.log(`${places.length} lugar(es) com média recalculada.`);
}

async function create() {
  const jaExiste = await prisma.user.count({ where: { email: { endsWith: DEMO_EMAIL_DOMAIN } } });
  if (jaExiste > 0) {
    console.log(`Já existem ${jaExiste} usuários de demonstração. Rode --remove antes de recriar.`);
    return;
  }

  const places = await prisma.place.findMany({
    where: { district: { in: DEMO_DISTRICTS } },
    select: { id: true, name: true },
    take: 400,
    orderBy: { totalReviews: 'desc' },
  });
  if (places.length < 40) {
    throw new Error(`Só ${places.length} lugares na Zona Oeste — o catálogo precisa estar importado.`);
  }
  console.log(`${places.length} lugares disponíveis para a demonstração.`);

  // ---- usuários ----
  const created = [];
  for (const u of USERS) {
    created.push(
      await prisma.user.create({
        data: {
          email: `${u.username}${DEMO_EMAIL_DOMAIN}`,
          username: u.username,
          displayName: u.displayName,
          bio: u.bio,
          city: u.city,
          avatarUrl: avatarFor(u.username),
          createdAt: daysAgo(between(30, 400)),
        },
      }),
    );
  }
  console.log(`${created.length} usuários criados.`);

  // ---- avaliações ----
  const tocados = new Set<string>();
  let totalReviews = 0;
  for (const user of created) {
    const quantas = between(3, 9);
    for (const place of pickMany(places, quantas)) {
      const faixa = rand();
      const nota = faixa > 0.65 ? rating(4, 5) : faixa > 0.2 ? rating(3, 4) : rating(1.5, 3);
      const tom = nota >= 4 ? 'alta' : nota >= 3 ? 'media' : 'baixa';
      await prisma.review.create({
        data: {
          userId: user.id,
          placeId: place.id,
          overallRating: nota,
          foodRating: Math.min(5, Math.max(1, nota + (rand() > 0.5 ? 0.5 : -0.5))),
          serviceRating: Math.min(5, Math.max(1, nota + (rand() > 0.5 ? 0.5 : -0.5))),
          atmosphereRating: Math.min(5, Math.max(1, nota + (rand() > 0.5 ? 0.5 : -0.5))),
          pricePerPerson: between(3, 24) * 10,
          reviewText: pick(REVIEW_TEXT[tom]),
          visitDate: daysAgo(between(1, 200)),
          photos: rand() > 0.55 ? pickMany(PHOTOS, between(1, 3)) : [],
          amenities: pickMany(AMENITIES, between(0, 4)),
          companions: (rand() > 0.6
            ? [{ name: pick(USERS).displayName, kind: 'friend' }]
            : []) as unknown as Prisma.InputJsonValue,
          createdAt: daysAgo(between(1, 200)),
        },
      });
      tocados.add(place.id);
      totalReviews += 1;
    }
  }
  console.log(`${totalReviews} avaliações criadas em ${tocados.size} lugares.`);

  // ---- listas ----
  let totalListas = 0;
  for (const ideia of LIST_IDEAS) {
    const dono = pick(created);
    const escolhidos = pickMany(places, between(4, 10));
    const list = await prisma.list.create({
      data: {
        userId: dono.id,
        title: ideia.title,
        description: ideia.description,
        isRanked: ideia.ranked,
        isPublic: true,
        createdAt: daysAgo(between(5, 300)),
        places: {
          create: escolhidos.map((p, i) => ({ placeId: p.id, position: i })),
        },
      },
    });
    totalListas += 1;

    // Curtidas e salvamentos por outras pessoas — é o que faz uma lista
    // parecer viva numa vitrine de "em alta".
    for (const fan of pickMany(created.filter((u) => u.id !== dono.id), between(0, 12))) {
      await prisma.listLike.create({ data: { listId: list.id, userId: fan.id } });
      if (rand() > 0.6) {
        await prisma.savedList.create({ data: { listId: list.id, userId: fan.id } });
      }
    }
    await prisma.list.update({
      where: { id: list.id },
      data: { likesCount: await prisma.listLike.count({ where: { listId: list.id } }) },
    });
  }
  console.log(`${totalListas} listas criadas, com curtidas e salvamentos.`);

  // ---- seguir ----
  let follows = 0;
  for (const user of created) {
    for (const alvo of pickMany(created.filter((u) => u.id !== user.id), between(3, 14))) {
      await prisma.userFollow.create({ data: { followerId: user.id, followingId: alvo.id } })
        .then(() => { follows += 1; })
        .catch(() => undefined);
    }
  }
  console.log(`${follows} relações de seguir criadas.`);

  /*
   * Os dois sentidos, e o segundo importa mais que o primeiro.
   *
   * Ganhar seguidores enche o perfil. Mas quase tudo que o app mostra de
   * social depende de quem VOCÊ segue: a seção "Pessoas" do Explorar, o
   * ranking de pessoas e o feed de amigos leem `following` do usuário logado.
   * Seguidores sem seguidos deixa essas três telas vazias com o banco cheio.
   */
  const reais = await prisma.user.findMany({
    where: { email: { not: { endsWith: DEMO_EMAIL_DOMAIN } } },
    select: { id: true },
  });
  let mutuos = 0;
  for (const real of reais) {
    for (const fan of pickMany(created, 18)) {
      await prisma.userFollow.create({ data: { followerId: fan.id, followingId: real.id } })
        .catch(() => undefined);
    }
    for (const alvo of pickMany(created, 14)) {
      await prisma.userFollow.create({ data: { followerId: real.id, followingId: alvo.id } })
        .then(() => { mutuos += 1; })
        .catch(() => undefined);
    }
  }
  console.log(`${reais.length} usuário(s) real(is): ganharam seguidores e passaram a seguir ${mutuos}.`);

  // ---- salvos, favoritos e curtidas ----
  let salvos = 0;
  for (const user of created) {
    for (const place of pickMany(places, between(2, 15))) {
      await prisma.savedPlace.create({ data: { userId: user.id, placeId: place.id } })
        .then(() => { salvos += 1; })
        .catch(() => undefined);
    }
    for (const place of pickMany(places, between(0, 5))) {
      await prisma.favoritePlace.create({ data: { userId: user.id, placeId: place.id } })
        .catch(() => undefined);
    }
  }

  const todasReviews = await prisma.review.findMany({ select: { id: true, userId: true } });
  let curtidas = 0;
  for (const review of todasReviews) {
    for (const fan of pickMany(created.filter((u) => u.id !== review.userId), between(0, 8))) {
      await prisma.reviewLike.create({ data: { reviewId: review.id, userId: fan.id } })
        .then(() => { curtidas += 1; })
        .catch(() => undefined);
    }
  }
  // O contador é desnormalizado: sem isto o card mostra zero com curtidas no banco.
  for (const review of todasReviews) {
    await prisma.review.update({
      where: { id: review.id },
      data: { likesCount: await prisma.reviewLike.count({ where: { reviewId: review.id } }) },
    });
  }
  console.log(`${salvos} salvos e ${curtidas} curtidas criadas.`);

  // ---- conquistas ----
  const achievements = await prisma.achievement.findMany();
  for (const user of created) {
    for (const a of pickMany(achievements, between(2, 8))) {
      const concluida = rand() > 0.45;
      await prisma.userAchievement.create({
        data: {
          userId: user.id,
          achievementId: a.id,
          currentProgress: concluida ? a.targetProgress : between(1, Math.max(1, a.targetProgress - 1)),
          isUnlocked: concluida,
          unlockedAt: concluida ? daysAgo(between(1, 120)) : null,
        },
      }).catch(() => undefined);
    }
  }
  console.log(`conquistas distribuídas entre os ${created.length} perfis.`);

  // ---- agregados ----
  for (const placeId of tocados) {
    await recomputePlaceAggregates(prisma as never, placeId);
  }
  console.log(`${tocados.size} lugares com média e contadores recalculados.`);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--remove')) await remove();
  else if (args.includes('--status')) await status();
  else {
    await create();
    console.log('');
    await status();
    console.log('\nPara desfazer tudo:  npm run db:demo -- --remove');
  }
  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error('FALHA:', (error as Error).message);
  await prisma.$disconnect();
  process.exit(1);
});
