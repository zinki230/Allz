import { notFound } from 'next/navigation';
import ProductDetail from '@/components/ProductDetail';
import { getCatalog, type Product } from '@/lib/catalog';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { products } = await getCatalog();
  const product = products.find((item) => item.id === id);
  if (!product) return { title: 'Produit introuvable', robots: { index: false, follow: true } };
  const description = product.description?.fr ?? product.alt;
  return {
    title: product.name,
    description,
    alternates: { canonical: `/produit/${product.id}` },
    openGraph: {
      type: 'product',
      url: `/produit/${id}`,
      title: product.name,
      description,
      siteName: 'Allz',
      locale: 'fr_CM',
      images: [{ url: product.image, alt: product.alt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: product.name,
      description,
      images: [product.image],
    },
  };
}

function productJsonLd(product: Product) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `https://allz-store.com/produit/${product.id}#product`,
    name: product.name,
    description: product.description?.fr ?? product.alt,
    image: [product.image, ...(product.gallery ?? [])].map((image) =>
      new URL(image, 'https://allz-store.com').toString(),
    ),
    sku: product.id,
    category: product.categories.join(' > '),
    ...(product.brand ? { brand: { '@type': 'Brand', name: product.brand } } : {}),
    offers: {
      '@type': 'Offer',
      url: `https://allz-store.com/produit/${product.id}`,
      priceCurrency: 'XAF',
      price: String(product.priceCfa),
      seller: { '@id': 'https://allz-store.com/#organization' },
    },
  };
}

/** Les 3 produits liés : même collection d'abord, puis les autres. */
function relatedProducts(id: string, products: Product[]): Product[] {
  const product = products.find((item) => item.id === id);
  if (!product) return [];

  const sameCollection = products.filter(
    (item) => item.id !== id && item.collection === product.collection,
  );
  const others = products.filter(
    (item) => item.id !== id && item.collection !== product.collection,
  );
  return [...sameCollection, ...others].slice(0, 3);
}

export default async function ProduitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const catalog = await getCatalog();
  const product = catalog.products.find((item) => item.id === id);
  if (!product) notFound();

  const jsonLd = JSON.stringify(productJsonLd(product))
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <ProductDetail product={product} related={relatedProducts(id, catalog.products)} />
    </>
  );
}
