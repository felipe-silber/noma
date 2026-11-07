/**
 * Cria/atualiza as categorias da aba Explorar sem tocar em mais nada.
 *
 * Diferente do `db:seed` (que limpa a base inteira antes de popular), este
 * script é idempotente e aditivo: faz upsert por `slug`, então pode rodar em
 * cima de um banco que já tem lugares importados.
 *
 * Cada categoria é uma consulta: os lugares entram nela por tipo de cozinha
 * (`cuisines`) ou por categoria do estabelecimento (`categories`) — a junção é
 * feita pelo CategoriesService na hora da leitura.
 *
 * Uso: npm run db:seed:categories
 */
import { CuisineType, PlaceCategory, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface CategorySeed {
  slug: string;
  name: string;
  emoji: string;
  imageUrl: string;
  cuisines: CuisineType[];
  categories: PlaceCategory[];
}

const categories: CategorySeed[] = [
  {
    slug: 'japones',
    name: 'Japonês',
    emoji: '🍣',
    imageUrl: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=800',
    cuisines: [CuisineType.japonesa],
    categories: [],
  },
  {
    slug: 'italiano',
    name: 'Italiano',
    emoji: '🍝',
    imageUrl: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=800',
    cuisines: [CuisineType.italiana],
    categories: [],
  },
  {
    slug: 'brasileiro',
    name: 'Brasileiro',
    emoji: '🇧🇷',
    imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800',
    cuisines: [CuisineType.brasileira],
    categories: [],
  },
  {
    slug: 'asiatico',
    name: 'Asiático',
    emoji: '🥢',
    imageUrl: 'https://images.unsplash.com/photo-1552611052-33e04de081de?w=800',
    cuisines: [CuisineType.asiatica],
    categories: [],
  },
  {
    slug: 'frances',
    name: 'Francês',
    emoji: '🥐',
    imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800',
    cuisines: [CuisineType.francesa],
    categories: [],
  },
  {
    slug: 'arabe',
    name: 'Árabe',
    emoji: '🧆',
    imageUrl: 'https://images.unsplash.com/photo-1633436375153-d7045cb93e38?w=800',
    cuisines: [CuisineType.mediterranea],
    categories: [],
  },
  {
    slug: 'mexicano',
    name: 'Mexicano',
    emoji: '🌮',
    imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800',
    cuisines: [CuisineType.mexicana],
    categories: [],
  },
  {
    slug: 'peruano',
    name: 'Peruano',
    emoji: '🐟',
    imageUrl: 'https://images.unsplash.com/photo-1535399831218-d5bd36d1a6b3?w=800',
    cuisines: [CuisineType.peruana],
    categories: [],
  },
  {
    slug: 'contemporaneo',
    name: 'Contemporâneo',
    emoji: '🍽️',
    imageUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800',
    cuisines: [CuisineType.contemporanea],
    categories: [],
  },
  {
    slug: 'cafe',
    name: 'Café',
    emoji: '☕️',
    imageUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800',
    cuisines: [],
    categories: [PlaceCategory.cafe, PlaceCategory.bakery],
  },
  {
    slug: 'bar',
    name: 'Bar',
    emoji: '🍸',
    imageUrl: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800',
    cuisines: [CuisineType.coqueteis],
    categories: [PlaceCategory.bar, PlaceCategory.speakeasy],
  },
  {
    slug: 'cervejaria',
    name: 'Cervejaria',
    emoji: '🍺',
    imageUrl: 'https://images.unsplash.com/photo-1436076863939-06870fe779c2?w=800',
    cuisines: [CuisineType.cervejaria],
    categories: [],
  },
  {
    slug: 'vinhos',
    name: 'Vinhos',
    emoji: '🍷',
    imageUrl: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800',
    cuisines: [CuisineType.vinhos],
    categories: [PlaceCategory.wine_bar],
  },
  {
    slug: 'vegetariano',
    name: 'Vegetariano',
    emoji: '🥗',
    imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800',
    cuisines: [CuisineType.vegetariana],
    categories: [],
  },
  {
    slug: 'padaria',
    name: 'Padaria',
    emoji: '🥖',
    imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800',
    cuisines: [],
    categories: [PlaceCategory.bakery],
  },
  {
    slug: 'rooftop',
    name: 'Rooftop',
    emoji: '🌇',
    imageUrl: 'https://images.unsplash.com/photo-1533777857889-4be7c70b33f7?w=800',
    cuisines: [],
    categories: [PlaceCategory.rooftop],
  },
];

async function main() {
  console.log(`🍽️  Criando/atualizando ${categories.length} categorias...`);

  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      create: category,
      update: {
        name: category.name,
        emoji: category.emoji,
        imageUrl: category.imageUrl,
        cuisines: category.cuisines,
        categories: category.categories,
      },
    });
  }

  // Mostra quantos lugares caem em cada categoria, para conferir na hora.
  console.log('\n   categoria            lugares');
  for (const category of categories) {
    const count = await prisma.place.count({
      where: {
        OR: [
          ...(category.cuisines.length ? [{ cuisine: { hasSome: category.cuisines } }] : []),
          ...(category.categories.length ? [{ category: { in: category.categories } }] : []),
        ],
      },
    });
    console.log(`   ${category.name.padEnd(20)} ${String(count).padStart(5)}`);
  }

  console.log('\n✅ Categorias prontas.');
}

main()
  .catch((err) => {
    console.error('❌ Falha ao criar categorias:', (err as Error).message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
