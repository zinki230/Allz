import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });

const categoryDefinitions = [
  { name: 'Homme', slug: 'homme', sortOrder: 1 },
  { name: 'Femme', slug: 'femme', sortOrder: 2 },
  { name: 'Enfants', slug: 'enfants', sortOrder: 3 },
] as const;

const starterProducts = [
  {
    slug: 'basket-bleue-blanche',
    name: 'Basket bleue et blanche',
    description:
      'Un coloris bleu, blanc et noir donne du relief à cette basket. Une paire facile à associer à un jean ou à une tenue décontractée.',
    price: 18500,
    categories: ['homme', 'femme'],
    image: '/images/product-air-jordan-1.webp',
    altText: 'Basket bleu, blanc et noir',
    sizes: [39, 40, 41, 42, 43, 44, 45],
  },
  {
    slug: 'basket-blanche-classique',
    name: 'Basket blanche classique',
    description:
      'Une basket blanche au style épuré, facile à porter au quotidien et à associer à différentes tenues.',
    price: 15000,
    categories: ['homme', 'femme'],
    image: '/images/product-air-force-1.webp',
    altText: 'Basket blanche',
    sizes: [39, 40, 41, 42, 43, 44, 45],
  },
  {
    slug: 'sneaker-noire-quotidienne',
    name: 'Sneaker noire quotidienne',
    description:
      'Une sneaker noire au style sobre, conçue pour compléter simplement les tenues décontractées de tous les jours.',
    price: 19300,
    categories: ['homme', 'femme'],
    image: '/images/product-sneakers.webp',
    altText: 'Sneaker noire',
    sizes: [39, 40, 41, 42, 43, 44],
  },
  {
    slug: 'chaussure-de-ville-berwick',
    name: 'Chaussure de ville classique',
    description:
      'Une silhouette habillée pour compléter une tenue de bureau ou accompagner une occasion particulière.',
    price: 18500,
    categories: ['homme'],
    image: '/images/boutique-berwick.webp',
    altText: 'Chaussure de ville noire',
    sizes: [40, 41, 42, 43, 44, 45],
  },
  {
    slug: 'slip-on-noir',
    name: 'Slip-on noir',
    description:
      'Un modèle sans lacets, simple à enfiler, avec un coloris noir qui s’accorde facilement à une tenue décontractée.',
    price: 15000,
    categories: ['femme'],
    image: '/images/boutique-slipon.webp',
    altText: 'Slip-on noir',
    sizes: [36, 37, 38, 39, 40, 41],
  },
  {
    slug: 'chaussure-double-boucle',
    name: 'Chaussure de ville à double boucle',
    description:
      'Deux boucles apportent un détail distinctif à cette chaussure de ville, adaptée aux tenues habillées.',
    price: 19300,
    categories: ['homme'],
    image: '/images/boutique-double-monk.webp',
    altText: 'Chaussure de ville à double boucle',
    sizes: [40, 41, 42, 43, 44, 45],
  },
  {
    slug: 'sneaker-enfant-noire',
    name: 'Sneaker enfant noire',
    description:
      'Une sneaker sombre au style facile à associer aux tenues de tous les jours. Pointures et disponibilité à confirmer.',
    price: 13000,
    categories: ['enfants'],
    image: '/images/product-sneakers.webp',
    altText: 'Sneaker noire pour enfant',
    sizes: [30, 31, 32, 33, 34, 35],
  },
] as const;

async function seedStarterCatalog() {
  try {
    const categories = new Map<string, string>();
    for (const definition of categoryDefinitions) {
      const category = await prisma.category.upsert({
        where: { slug: definition.slug },
        update: {},
        create: definition,
        select: { id: true },
      });
      categories.set(definition.slug, category.id);
    }

    let created = 0;
    let skipped = 0;
    for (const product of starterProducts) {
      const existing = await prisma.product.findUnique({
        where: { slug: product.slug },
        select: { id: true },
      });
      if (existing) {
        skipped += 1;
        continue;
      }

      const categoryLinks = product.categories.map((slug) => {
        const categoryId = categories.get(slug);
        if (!categoryId) throw new Error(`Unknown category: ${slug}`);
        return { categoryId };
      });

      await prisma.product.create({
        data: {
          slug: product.slug,
          name: product.name,
          description: product.description,
          price: product.price,
          currency: 'XAF',
          status: 'DRAFT',
          categories: { create: categoryLinks },
          images: {
            create: {
              url: `https://allz-store.com${product.image}`,
              altText: product.altText,
              sortOrder: 0,
              isPrimary: true,
            },
          },
          variants: {
            create: product.sizes.map((size) => ({
              sku: `STARTER-${product.slug}-${size}`.toUpperCase(),
              name: `Pointure ${size}`,
              attributes: { size },
            })),
          },
        },
        select: { id: true },
      });
      created += 1;
    }

    console.log(
      `Starter catalog: ${created} drafts created, ${skipped} existing products skipped.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

void seedStarterCatalog();
