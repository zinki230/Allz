import { notFound } from 'next/navigation';
import ProductDetail from '@/components/ProductDetail';
import { getCatalog, type Product } from '@/lib/catalog';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { products } = await getCatalog();
  const product = products.find((item) => item.id === id);
  if (!product) return { title: 'Produit introuvable Allz' };
  return {
    title: `${product.name} Allz`,
    description: product.description?.fr ?? product.alt,
    openGraph: {
      type: 'website',
      url: `/produit/${id}`,
      title: product.name,
      description: product.description?.fr ?? product.alt,
      images: [{ url: product.image, alt: product.alt }],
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

  return <ProductDetail product={product} related={relatedProducts(id, catalog.products)} />;
}
