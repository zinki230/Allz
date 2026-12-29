import { config } from 'dotenv';
config({ path: '../../.env' });
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });

const products = [
  {
    slug: 'sandale-sabot-femme-marron-imprime',
    name: 'Sandales sabots à plateforme marron imprimé',
    description:
      'Sandales ouvertes à plateforme épaisse, brides marron et semelle à motif multicolore. Un modèle original à porter avec une tenue décontractée ou habillée. Visuel issu du flyer Allz ; référence exacte et disponibilité à confirmer.',
    price: 10000,
    image: '/images/catalog/flyer-femme-sabot-marron.webp',
    altText: 'Sandales sabots marron à plateforme et semelle imprimée',
    sizes: [36, 37, 38, 39, 40, 41],
  },
  {
    slug: 'sandale-sabot-femme-blanc-boucle',
    name: 'Sandales sabots blanches à boucles',
    description:
      'Sandales blanches ouvertes avec brides à boucles, détails dorés et plateforme à motif. Une silhouette marquée qui reste facile à associer. Visuel issu du flyer Allz ; référence exacte et disponibilité à confirmer.',
    price: 10000,
    image: '/images/catalog/flyer-femme-sabot-blanc.webp',
    altText: 'Sandales sabots blanches à boucles et plateforme imprimée',
    sizes: [36, 37, 38, 39, 40, 41],
  },
  {
    slug: 'mule-femme-rouge-semelle-epaisse',
    name: 'Mules rouges à plateforme',
    description:
      'Mules ouvertes rouges à talon bloc et semelle épaisse. Le flyer présente également des variantes de couleur noire, marron et blanche. Le flyer ne précise pas les pointures ; la gamme 36 à 41 est provisoire et doit être confirmée avant publication.',
    price: 8000,
    image: '/images/catalog/flyer-femme-mule-rouge.webp',
    altText: 'Mules rouges ouvertes à plateforme et talon bloc',
    sizes: [36, 37, 38, 39, 40, 41],
  },
  {
    slug: 'sandale-femme-plateforme-brillante',
    name: 'Sandales à talon bloc et détails brillants',
    description:
      'Sandales ouvertes à plateforme, talon bloc et bande brillante. Le flyer montre plusieurs coloris, dont blanc, bordeaux et bleu. Référence exacte et disponibilité à confirmer.',
    price: 15000,
    image: '/images/catalog/flyer-femme-sandale-argentee.webp',
    altText: 'Sandales plateforme blanches avec détails brillants',
    sizes: [36, 37, 38, 39, 40, 41],
  },
  {
    slug: 'bottine-femme-fourree-noire-camel',
    name: 'Bottines à lacets et revers fourré noir et camel',
    description:
      'Bottines à lacets, revers fourré, talon bloc et semelle crantée. Ce flyer présente les coloris noir et camel. Référence exacte et disponibilité à confirmer.',
    price: 15000,
    image: '/images/catalog/flyer-femme-bottine-noire-brune.webp',
    altText: 'Bottines à lacets fourrées noires et camel',
    sizes: [36, 37, 38, 39, 40, 41],
  },
  {
    slug: 'bottine-femme-fourree-camel',
    name: 'Bottines camel à revers fourré',
    description:
      'Bottines camel à lacets avec revers fourré, détails décoratifs et talon bloc sur semelle crantée. Référence exacte et disponibilité à confirmer.',
    price: 15000,
    image: '/images/catalog/flyer-femme-bottine-camel.webp',
    altText: 'Bottines camel à lacets et revers fourré',
    sizes: [36, 37, 38, 39, 40, 41],
  },
  {
    slug: 'bottine-femme-fourree-noire',
    name: 'Bottines noires à revers fourré',
    description:
      'Bottines noires à lacets avec revers fourré, détails décoratifs et talon bloc sur semelle crantée. Référence exacte et disponibilité à confirmer.',
    price: 15000,
    image: '/images/catalog/flyer-femme-bottine-noire.webp',
    altText: 'Bottines noires à lacets et revers fourré',
    sizes: [36, 37, 38, 39, 40, 41],
  },
  {
    slug: 'sandale-femme-compensee-denim',
    name: 'Sandales compensées effet denim',
    description:
      'Sandales ouvertes à talon compensé habillé d’un effet corde, brides bleu denim, détails métalliques et boucle. Le flyer indique les pointures 36 à 40. Référence exacte et disponibilité à confirmer.',
    price: 10000,
    image: '/images/catalog/flyer-femme-sandale-denim.webp',
    altText: 'Sandales compensées bleues effet denim',
    sizes: [36, 37, 38, 39, 40],
  },
  {
    slug: 'sandale-femme-noire-plateforme-imprimee',
    name: 'Sandales noires à plateforme imprimée',
    description:
      'Sandales noires ouvertes à plateforme épaisse avec semelle à motif multicolore et détails métalliques. Référence exacte et disponibilité à confirmer.',
    price: 10000,
    image: '/images/catalog/flyer-femme-sandale-imprimee.webp',
    altText: 'Sandales noires à plateforme avec semelle imprimée',
    sizes: [36, 37, 38, 39, 40, 41],
  },
  {
    slug: 'sandale-femme-plateforme-bleu-blanc',
    name: 'Sandales à plateforme bleu et blanc',
    description:
      'Sandales ouvertes à talon bloc brillant, avec brides blanches et empiècement bleu. Le flyer indique 15 000 FCFA. La gamme 36 à 41 est reprise du coloris bordeaux du même modèle et reste à confirmer avant publication.',
    price: 15000,
    image: '/images/catalog/flyer-femme-sandale-plateforme-bleue.webp',
    altText: 'Sandales à plateforme bleu et blanc avec talon brillant',
    sizes: [36, 37, 38, 39, 40, 41],
  },
  {
    slug: 'sandale-femme-plateforme-bordeaux-blanc',
    name: 'Sandales à plateforme bordeaux et blanc',
    description:
      'Sandales ouvertes à talon bloc brillant, avec brides blanches et empiècement bordeaux. Le flyer indique les pointures 36 à 41.',
    price: 15000,
    image: '/images/catalog/flyer-femme-sandale-plateforme-bordeaux.webp',
    altText: 'Sandales à plateforme bordeaux et blanc avec talon brillant',
    sizes: [36, 37, 38, 39, 40, 41],
  },
  {
    slug: 'sandale-femme-plateforme-noire-brillante',
    name: 'Sandales noires à plateforme et talon brillant',
    description:
      'Sandales noires ouvertes à plateforme épaisse, brides décoratives et talon bloc brillant. Le flyer indique 15 000 FCFA. La gamme 36 à 41 est une déduction à confirmer avant publication.',
    price: 15000,
    image: '/images/catalog/flyer-femme-sandale-plateforme-noire.webp',
    altText: 'Sandales noires à plateforme et talon brillant',
    sizes: [36, 37, 38, 39, 40, 41],
  },
  {
    slug: 'sandale-femme-double-bride-blanche',
    name: 'Sandales blanches à double bride',
    description:
      'Sandales ouvertes blanches à plateforme et talon bloc habillés d’un effet brillant. Le flyer indique les pointures 36 à 41.',
    price: 15000,
    image: '/images/catalog/flyer-femme-sandale-double-bride-blanche.webp',
    altText: 'Sandales blanches à double bride et talon bloc brillant',
    sizes: [36, 37, 38, 39, 40, 41],
  },
  {
    slug: 'sandale-femme-compensee-violette',
    name: 'Sandales compensées violettes à semelle corde',
    description:
      'Sandales compensées violettes à brides décorées, détails métalliques et semelle effet corde. Le flyer indique les pointures 36 à 40.',
    price: 10000,
    image: '/images/catalog/flyer-femme-compensee-violette.webp',
    altText: 'Sandales compensées violettes à semelle corde',
    sizes: [36, 37, 38, 39, 40],
  },
  {
    slug: 'sandale-femme-compensee-noire',
    name: 'Sandales compensées noires à semelle corde',
    description:
      'Sandales compensées noires à brides décorées, détails métalliques et semelle effet corde. Le flyer indique les pointures 36 à 40.',
    price: 10000,
    image: '/images/catalog/flyer-femme-compensee-noire.webp',
    altText: 'Sandales compensées noires à semelle corde',
    sizes: [36, 37, 38, 39, 40],
  },
  {
    slug: 'sandale-femme-sabot-marron-multicolore',
    name: 'Sandales sabots marron à semelle multicolore',
    description:
      'Sandales sabots marron à plateforme épaisse, brides à boucles et semelle à motif multicolore. Le flyer indique les pointures 36 à 41.',
    price: 10000,
    image: '/images/catalog/flyer-femme-sabot-marron-imprime-2.webp',
    altText: 'Sandales sabots marron à semelle multicolore',
    sizes: [36, 37, 38, 39, 40, 41],
  },
] as const;

async function seedWomenFlyerCatalog() {
  try {
    const category = await prisma.category.findUnique({
      where: { slug: 'femme' },
      select: { id: true },
    });
    if (!category) throw new Error('Category "femme" is missing; create it before seeding.');

    let created = 0;
    let skipped = 0;
    for (const product of products) {
      const existing = await prisma.product.findUnique({
        where: { slug: product.slug },
        select: { id: true },
      });
      if (existing) {
        if (product.sizes.length > 0) {
          const existingVariants = await prisma.productVariant.findMany({
            where: { productId: existing.id },
            select: { sku: true },
          });
          const existingSkus = new Set(existingVariants.map((variant) => variant.sku));
          const missingVariants = product.sizes
            .map((size) => ({
              sku: `FLYER-${product.slug}-${size}`.toUpperCase(),
              name: `Pointure ${size}`,
              attributes: { size },
            }))
            .filter((variant) => !existingSkus.has(variant.sku));
          if (missingVariants.length > 0) {
            await prisma.productVariant.createMany({
              data: missingVariants.map((variant) => ({ ...variant, productId: existing.id })),
            });
          }
        }
        skipped += 1;
        continue;
      }

      await prisma.product.create({
        data: {
          slug: product.slug,
          name: product.name,
          description: product.description,
          price: product.price,
          currency: 'XAF',
          status: 'DRAFT',
          categories: { create: [{ categoryId: category.id }] },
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
              sku: `FLYER-${product.slug}-${size}`.toUpperCase(),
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
      `Women flyer catalog: ${created} drafts created, ${skipped} existing products skipped.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

void seedWomenFlyerCatalog();
