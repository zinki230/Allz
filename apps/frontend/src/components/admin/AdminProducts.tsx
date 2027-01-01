'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { formatCfa } from '@/lib/catalog';
import { getAccessToken } from '@/lib/session';
import { useManagedBrands } from '@/lib/brands';
import { useLocale } from '@/components/LocaleProvider';
import { TIER_LABELS } from '@/lib/catalog';
import AdminTableScroll from '@/components/admin/AdminTableScroll';

type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  description: string | null;
  descriptionEn: string | null;
  videoUrl: string | null;
  status: string;
  price: string | number;
  currency: string;
  isFeatured: boolean;
  tier: 'ENTRY' | 'MID' | 'HIGH' | 'PREMIUM';
  images: Array<{
    url: string;
    altText: string | null;
    colorName: string | null;
    colorHex: string | null;
  }>;
  categories: Array<{ category: { id: string; name: string } }>;
  variants: Array<{
    id: string;
    sku: string;
    name: string;
    attributes: unknown;
    isActive: boolean;
    stocks: Array<{ quantityOnHand: number; quantityReserved: number }>;
  }>;
};
type Category = { id: string; name: string; slug: string };
type Warehouse = { id: string; code: string; name: string; city: string };
type PendingImage = {
  id: string;
  preview: string;
  url: string | null;
  error: string | null;
  uploading: boolean;
};
type ColorDraft = { name: string; hex: string; uploads: PendingImage[] };

const COLOR_OPTIONS = [
  { name: 'Noir', hex: '#000000' },
  { name: 'Blanc', hex: '#FFFFFF' },
  { name: 'Gris', hex: '#9E9E9E' },
  { name: 'Rouge', hex: '#E53935' },
  { name: 'Rose', hex: '#EC407A' },
  { name: 'Orange', hex: '#FB8C00' },
  { name: 'Jaune', hex: '#FDD835' },
  { name: 'Vert', hex: '#43A047' },
  { name: 'Bleu', hex: '#1E88E5' },
  { name: 'Bleu marine', hex: '#1A237E' },
  { name: 'Violet', hex: '#8E24AA' },
  { name: 'Marron', hex: '#6D4C41' },
  { name: 'Beige', hex: '#D7CCC8' },
  { name: 'Dore', hex: '#FFD700' },
  { name: 'Argent', hex: '#C0C0C0' },
  { name: 'Turquoise', hex: '#00BCD4' },
  { name: 'Kaki', hex: '#827717' },
  { name: 'Bordeaux', hex: '#880E4F' },
];

const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

async function responseError(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string | string[] };
    if (Array.isArray(body.message) && body.message.length) return body.message.join(', ');
    if (typeof body.message === 'string' && body.message.trim()) return body.message;
  } catch {
    // La réponse peut être vide (proxy ou limite de taille).
  }
  if (response.status === 413)
    return 'Le fichier est trop volumineux. Réduisez sa taille puis réessayez.';
  if (response.status === 401 || response.status === 403)
    return 'Votre session ne permet plus cet enregistrement. Reconnectez-vous puis réessayez.';
  return fallback;
}

function productImageSource(url: string | undefined) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return API ? new URL(url, API).toString() : url;
}

/** Accepte « 36, 37, 38 », « 36 37 38 » ou « 36-41 ». */
function parseSizes(value: string): number[] {
  const sizes = new Set<number>();
  for (const part of value
    .replace(/\s*[-–]\s*/g, '-')
    .split(/[,;\s]+/)
    .filter(Boolean)) {
    const range = part.match(/^(\d+)-(\d+)$/);
    if (range) {
      const start = Number(range[1]);
      const end = Number(range[2]);
      if (Number.isInteger(start) && Number.isInteger(end) && end >= start && end - start <= 30) {
        for (let size = start; size <= end; size += 1) sizes.add(size);
      }
      continue;
    }
    const size = Number(part);
    if (Number.isInteger(size) && size > 0) sizes.add(size);
  }
  return [...sizes].sort((a, b) => a - b);
}

function variantShape(size: unknown, color: unknown): string | null {
  const numericSize = Number(size);
  if (!Number.isFinite(numericSize)) return null;
  return `${String(color ?? '')
    .trim()
    .toLocaleLowerCase()}|${numericSize}`;
}

function sameVariantShapes(
  existing: Product['variants'],
  proposed: Array<{ attributes: Record<string, unknown> }>,
): boolean {
  const existingShapes = new Set(
    existing
      .filter((variant) => variant.isActive)
      .map((variant) => {
        const attributes =
          variant.attributes && typeof variant.attributes === 'object'
            ? (variant.attributes as Record<string, unknown>)
            : {};
        const size =
          attributes.size ?? attributes.pointure ?? variant.name.match(/\d+(?:\.\d+)?/)?.[0];
        return variantShape(size, attributes.color);
      })
      .filter((shape): shape is string => shape !== null),
  );
  const proposedShapes = new Set(
    proposed
      .map((variant) => variantShape(variant.attributes.size, variant.attributes.color))
      .filter((shape): shape is string => shape !== null),
  );
  return (
    existingShapes.size === proposedShapes.size &&
    [...existingShapes].every((shape) => proposedShapes.has(shape))
  );
}

function variantStockOnHand(variant: Product['variants'][number]) {
  return variant.stocks.reduce((sum, stock) => sum + stock.quantityOnHand, 0);
}

function activeVariantSkuByShape(variants: Product['variants']) {
  const map = new Map<string, string>();
  for (const variant of variants) {
    if (!variant.isActive) continue;
    const attributes =
      variant.attributes && typeof variant.attributes === 'object'
        ? (variant.attributes as Record<string, unknown>)
        : {};
    const size =
      attributes.size ?? attributes.pointure ?? variant.name.match(/\d+(?:\.\d+)?/)?.[0];
    const shape = variantShape(size, attributes.color);
    if (shape) map.set(shape, variant.sku);
  }
  return map;
}

export default function AdminProducts() {
  const { user, isReady } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [warehouseId, setWarehouseId] = useState('');
  const [stockQuantities, setStockQuantities] = useState<Record<string, string>>({});
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [notice, setNotice] = useState('');
  const [generalUploads, setGeneralUploads] = useState<PendingImage[]>([]);
  const [keepCurrentImages, setKeepCurrentImages] = useState(true);
  const [removedExisting, setRemovedExisting] = useState<string[]>([]);
  const [colorDrafts, setColorDrafts] = useState<ColorDraft[]>([]);
  const managedBrands = useManagedBrands();
  const { tv } = useLocale();
  const [newCategoryName, setNewCategoryName] = useState('');
  const [videoUploading, setVideoUploading] = useState(false);
  const [draft, setDraft] = useState({
    name: '',
    brand: '',
    slug: '',
    description: '',
    descriptionEn: '',
    videoUrl: '',
    price: '',
    categoryIds: [] as string[],
    tier: 'MID' as Product['tier'],
    sizes: '38, 39, 40, 41, 42',
  });
  const brandOptions = [
    ...new Set([...managedBrands, ...products.map((product) => product.brand?.trim() ?? '')]),
  ]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'fr'));
  const imageKey = (image: { url: string; colorName: string | null }) =>
    `${image.colorName ?? ''}|${image.url}`;
  const existingImages = keepCurrentImages
    ? (editing?.images ?? []).filter((image) => !removedExisting.includes(imageKey(image)))
    : [];
  const editingSkuByShape = editing
    ? activeVariantSkuByShape(editing.variants)
    : new Map<string, string>();
  const editingStockBySku = new Map<string, number>();
  if (editing)
    for (const variant of editing.variants)
      if (variant.isActive) editingStockBySku.set(variant.sku, variantStockOnHand(variant));

  async function addCategory() {
    const name = newCategoryName.trim();
    if (!name) return;
    const token = getAccessToken();
    if (!API || !token) return setError('Reconnectez-vous pour ajouter une catégorie.');
    const slug = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    try {
      const response = await fetch(`${API}/categories`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ name, slug }),
      });
      if (!response.ok) throw new Error('Ajout de la catégorie impossible.');
      const created = (await response.json()) as Category;
      setCategories((prev) => [
        ...prev.filter((item) => item.id !== created.id),
        { id: created.id, name: created.name, slug: created.slug },
      ]);
      setDraft((prev) => ({
        ...prev,
        categoryIds: prev.categoryIds.includes(created.id)
          ? prev.categoryIds
          : [...prev.categoryIds, created.id],
      }));
      setNewCategoryName('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erreur API');
    }
  }

  async function handleVideoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const token = getAccessToken();
    if (!API || !token) return setError('Reconnectez-vous pour ajouter une vidéo.');
    setVideoUploading(true);
    setError('');
    try {
      if (file.size > 60 * 1024 * 1024) throw new Error('Chaque vidéo doit faire 60 Mo maximum.');
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch(`${API}/admin/products/videos`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}` },
        body: formData,
      });
      if (!response.ok)
        throw new Error(
          'Téléversement refusé. Choisissez une vidéo MP4, WebM ou MOV de 60 Mo maximum.',
        );
      const uploaded = (await response.json()) as { url: string };
      setDraft((prev) => ({ ...prev, videoUrl: new URL(uploaded.url, API).toString() }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erreur API');
    } finally {
      setVideoUploading(false);
      input.value = '';
    }
  }

  async function uploadImageFile(file: File): Promise<string> {
    const token = getAccessToken();
    if (!API || !token) throw new Error('Reconnectez-vous pour téléverser une image.');
    if (file.size > 5 * 1024 * 1024) throw new Error('Chaque image doit faire 5 Mo maximum.');
    const formData = new FormData();
    formData.append('files', file);
    const response = await fetch(`${API}/admin/products/images`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: formData,
    });
    if (!response.ok)
      throw new Error(
        await responseError(
          response,
          'Téléversement refusé. Choisissez une image JPEG, PNG, WebP, AVIF ou HEIC de 5 Mo maximum.',
        ),
      );
    const uploaded = (await response.json()) as { urls: string[] };
    if (!uploaded.urls?.[0]) throw new Error('Réponse de téléversement invalide.');
    return new URL(uploaded.urls[0], API).toString();
  }

  const load = useCallback(async () => {
    const token = getAccessToken();
    if (!API || !token) {
      setError('Connectez-vous avec un compte autorisé pour charger le catalogue.');
      setLoading(false);
      return;
    }
    const response = await fetch(`${API}/admin/products`, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!response.ok)
      throw new Error('Impossible de charger les produits depuis la base de données.');
    setProducts((await response.json()) as Product[]);
    const categoryResponse = await fetch(`${API}/categories`, { cache: 'no-store' });
    if (categoryResponse.ok) setCategories((await categoryResponse.json()) as Category[]);
    const warehouseResponse = await fetch(`${API}/admin/warehouses`, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (warehouseResponse.ok) {
      const availableWarehouses = (await warehouseResponse.json()) as Warehouse[];
      setWarehouses(availableWarehouses);
      setWarehouseId((current) => current || availableWarehouses[0]?.id || '');
    }
    setError('');
  }, []);

  async function createProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAccessToken();
    if (!API || !token) return setError('Reconnectez-vous pour créer un produit.');
    const slug = (draft.slug || draft.name)
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const sizes = parseSizes(draft.sizes);
    if (
      !slug ||
      !draft.name.trim() ||
      !Number.isInteger(Number(draft.price)) ||
      Number(draft.price) < 0 ||
      !sizes.length
    ) {
      setError(
        'Renseignez le nom, un prix entier en XAF et au moins une pointure (ex. 36, 37 ou 36-41).',
      );
      return;
    }
    setCreating(true);
    setError('');
    try {
      const uploadedImages: Array<{
        url: string;
        colorName?: string;
        colorHex?: string;
      }> = [];
      const retainedImageCount = existingImages.length;
      const selectedImageCount =
        generalUploads.length + colorDrafts.reduce((sum, group) => sum + group.uploads.length, 0);
      if (retainedImageCount + selectedImageCount > 8) {
        throw new Error('Un produit peut contenir au maximum 8 images au total.');
      }
      if (videoUploading) throw new Error('Conversion de la vidéo en cours…');
      if (
        generalUploads.some((item) => item.uploading) ||
        colorDrafts.some((group) => group.uploads.some((item) => item.uploading))
      )
        throw new Error('Téléversement des images en cours…');
      if (generalUploads.some((item) => !item.url))
        throw new Error('Une image sans coloris n’a pas pu être téléversée.');
      if (generalUploads.length) {
        uploadedImages.push(
          ...generalUploads
            .filter((item): item is PendingImage & { url: string } => Boolean(item.url))
            .map((item) => ({ url: item.url })),
        );
      }
      for (const group of colorDrafts) {
        if (!group.name.trim() || !/^#[0-9a-f]{6}$/i.test(group.hex)) {
          throw new Error('Renseignez le nom et la couleur hexadécimale de chaque coloris.');
        }
        if (group.uploads.some((item) => !item.url))
          throw new Error(`Une image du coloris ${group.name} n’a pas pu être téléversée.`);
        const hasSavedImages = Boolean(
          existingImages.some((image) => image.colorName === group.name.trim()),
        );
        if (!group.uploads.length && (!editing || !hasSavedImages))
          throw new Error(`Ajoutez au moins une image pour le coloris ${group.name}.`);
        if (!group.uploads.length) continue;
        uploadedImages.push(
          ...group.uploads
            .filter((item): item is PendingImage & { url: string } => Boolean(item.url))
            .map((item) => ({
              url: item.url,
              colorName: group.name.trim(),
              colorHex: group.hex.toUpperCase(),
            })),
        );
      }
      const colorSlug = (value: string) =>
        value
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
      const variants = sizes.flatMap((shoeSize) =>
        colorDrafts.length
          ? colorDrafts.map((group) => {
              const attributes = {
                size: shoeSize,
                color: group.name.trim(),
                colorHex: group.hex.toUpperCase(),
              };
              return {
                sku:
                  editingSkuByShape.get(variantShape(shoeSize, attributes.color) ?? '') ??
                  `${slug}-${colorSlug(group.name)}-${shoeSize}`.toUpperCase().slice(0, 100),
                name: `${group.name.trim()} · pointure ${shoeSize}`,
                attributes,
              };
            })
          : [
              {
                sku:
                  editingSkuByShape.get(variantShape(shoeSize, undefined) ?? '') ??
                  `${slug}-${shoeSize}`.toUpperCase().slice(0, 100),
                name: `Pointure ${shoeSize}`,
                attributes: { size: shoeSize },
              },
            ],
      );
      const variantsWithStock = variants.map((variant) => {
        const quantity = Number(
          stockQuantities[variant.sku] ?? editingStockBySku.get(variant.sku) ?? 0,
        );
        if (!Number.isInteger(quantity) || quantity < 0)
          throw new Error(
            `Stock invalide pour ${variant.name}. Saisissez un entier positif ou zéro.`,
          );
        return { ...variant, initialStock: quantity };
      });
      const stockChanged = Boolean(
        editing &&
          variants.some(
            (variant) =>
              Number(stockQuantities[variant.sku] ?? editingStockBySku.get(variant.sku) ?? 0) !==
              (editingStockBySku.get(variant.sku) ?? 0),
          ),
      );
      const shouldReplaceVariants = !editing || !sameVariantShapes(editing.variants, variants);
      const response = await fetch(editing ? `${API}/products/${editing.id}` : `${API}/products`, {
        method: editing ? 'PATCH' : 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          name: draft.name.trim(),
          brand: draft.brand.trim(),
          slug,
          price: Number(draft.price),
          tier: draft.tier,
          ...(warehouseId ? { warehouseId } : {}),
          description: draft.description.trim(),
          descriptionEn: draft.descriptionEn.trim(),
          ...(draft.videoUrl.trim()
            ? { videoUrl: draft.videoUrl.trim() }
            : editing && editing.videoUrl
              ? { videoUrl: '' }
              : {}),
          ...(editing
            ? { categoryIds: draft.categoryIds }
            : draft.categoryIds.length
              ? { categoryIds: draft.categoryIds }
              : {}),
          ...(shouldReplaceVariants || stockChanged ? { variants: variantsWithStock } : {}),
          ...(uploadedImages.length || (editing && (!keepCurrentImages || removedExisting.length))
            ? {
                images: [
                  ...existingImages,
                  ...uploadedImages.map((image) => ({
                    ...image,
                    altText: draft.name.trim(),
                  })),
                ],
              }
            : {}),
        }),
      });
      if (!response.ok) {
        throw new Error(
          await responseError(
            response,
            response.status === 409
              ? 'Ce slug ou un SKU existe déjà.'
              : 'Création refusée par l’API. Vérifiez les informations saisies.',
          ),
        );
      }
      setShowCreate(false);
      setEditing(null);
      setDraft({
        name: '',
        brand: '',
        slug: '',
        description: '',
        descriptionEn: '',
        videoUrl: '',
        price: '',
        categoryIds: [],
        tier: 'MID',
        sizes: '38, 39, 40, 41, 42',
      });
      setNewCategoryName('');
      setGeneralUploads([]);
      setKeepCurrentImages(true);
      setRemovedExisting([]);
      setColorDrafts([]);
      setStockQuantities({});
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erreur API');
    } finally {
      setCreating(false);
    }
  }

  async function publishProduct(product: Product) {
    const token = getAccessToken();
    if (!API || !token) return;
    try {
      const response = await fetch(`${API}/products/${product.id}/publish`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        let m = 'Publication impossible.';
        try {
          const b = (await response.json()) as { message?: string | string[] };
          m = Array.isArray(b?.message) ? b.message.join(', ') : b?.message || m;
        } catch {
          // Ignore a non-JSON error response.
        }
        throw new Error(m);
      }
      await load();
      setSelectedProduct(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erreur API');
    }
  }

  async function unpublishProduct(product: Product) {
    const token = getAccessToken();
    if (!API || !token) return;
    try {
      const response = await fetch(`${API}/products/${product.id}/unpublish`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        let m = 'Mise à jour impossible.';
        try {
          const b = (await response.json()) as { message?: string | string[] };
          m = Array.isArray(b?.message) ? b.message.join(', ') : b?.message || m;
        } catch {
          // Ignore a non-JSON error response.
        }
        throw new Error(m);
      }
      await load();
      setSelectedProduct(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erreur API');
    }
  }

  function editProduct(product: Product) {
    setSelectedProduct(null);
    setEditing(product);
    setStockQuantities({});
    setWarehouseId('');
    setDraft({
      name: product.name,
      brand: product.brand ?? '',
      slug: product.slug,
      description: product.description ?? '',
      descriptionEn: product.descriptionEn ?? '',
      videoUrl: product.videoUrl ?? '',
      price: String(Number(product.price)),
      categoryIds: product.categories.map(({ category }) => category.id),
      tier: product.tier,
      sizes: product.variants
        .map((variant) => {
          const attributes =
            variant.attributes && typeof variant.attributes === 'object'
              ? (variant.attributes as Record<string, unknown>)
              : {};
          const size = Number(
            attributes.size ?? attributes.pointure ?? variant.name.match(/\d+(?:\.\d+)?/)?.[0],
          );
          return Number.isFinite(size) ? String(size) : '';
        })
        .filter(Boolean)
        .join(', '),
    });
    setGeneralUploads([]);
    setKeepCurrentImages(true);
    setRemovedExisting([]);
    const existingColors = new Map<string, { name: string; hex: string }>();
    for (const image of product.images) {
      if (image.colorName) {
        existingColors.set(image.colorName, {
          name: image.colorName,
          hex: image.colorHex ?? '#808080',
        });
      }
    }
    for (const variant of product.variants) {
      const attributes =
        variant.attributes && typeof variant.attributes === 'object'
          ? (variant.attributes as Record<string, unknown>)
          : {};
      if (typeof attributes.color === 'string') {
        existingColors.set(attributes.color, {
          name: attributes.color,
          hex: typeof attributes.colorHex === 'string' ? attributes.colorHex : '#808080',
        });
      }
    }
    setColorDrafts([...existingColors.values()].map((color) => ({ ...color, uploads: [] })));
    setShowCreate(true);
  }

  function startImageUploads(files: File[], target: 'general' | number) {
    const items: PendingImage[] = files.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      preview: URL.createObjectURL(file),
      url: null,
      error: null,
      uploading: true,
    }));
    if (target === 'general') setGeneralUploads(items);
    else
      setColorDrafts((current) =>
        current.map((item, index) => (index === target ? { ...item, uploads: items } : item)),
      );
    files.forEach((file, index) => {
      const item = items[index]!;
      void uploadImageFile(file)
        .then((url) => updatePendingImage(target, item.id, { url, uploading: false, error: null }))
        .catch((cause: unknown) =>
          updatePendingImage(target, item.id, {
            uploading: false,
            error: cause instanceof Error ? cause.message : 'Erreur API',
          }),
        );
    });
  }

  function updatePendingImage(
    target: 'general' | number,
    id: string,
    patch: Partial<PendingImage>,
  ) {
    if (target === 'general')
      setGeneralUploads((current) =>
        current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      );
    else
      setColorDrafts((current) =>
        current.map((item, index) =>
          index === target
            ? {
                ...item,
                uploads: item.uploads.map((image) =>
                  image.id === id ? { ...image, ...patch } : image,
                ),
              }
            : item,
        ),
      );
  }

  function removePendingImage(target: 'general' | number, id: string) {
    if (target === 'general')
      setGeneralUploads((current) => current.filter((item) => item.id !== id));
    else
      setColorDrafts((current) =>
        current.map((item, index) =>
          index === target
            ? { ...item, uploads: item.uploads.filter((image) => image.id !== id) }
            : item,
        ),
      );
  }

  async function clearAllProducts() {
    if (products.length === 0) return;
    if (
      !window.confirm(
        `Vider complètement la base des articles ?\n\nLes ${products.length} produits, leurs variantes, images, stocks et mouvements seront supprimés définitivement.`,
      )
    )
      return;
    if (
      !window.confirm(
        'Dernière confirmation : cette suppression est irréversible. Les lignes de commande liées à ces articles seront aussi effacées. Continuer ?',
      )
    )
      return;
    const token = getAccessToken();
    if (!API || !token) return setError('Reconnectez-vous pour vider les articles.');
    setClearing(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`${API}/admin/products`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${token}` },
      });
      if (!response.ok)
        throw new Error(await responseError(response, 'Suppression complète impossible.'));
      const result = (await response.json()) as { products?: number };
      setSelectedProduct(null);
      setEditing(null);
      await load();
      setNotice(`Base vidée : ${result.products ?? 0} produit(s) supprimé(s).`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erreur API');
    } finally {
      setClearing(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (
      !window.confirm(
        `Archiver « ${product.name} » ? Le produit sera retiré de la boutique. Son historique de commandes et de stock sera conservé.`,
      )
    )
      return;
    const token = getAccessToken();
    if (!API || !token) return setError('Reconnectez-vous pour supprimer un produit.');
    try {
      const response = await fetch(`${API}/products/${product.id}`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        let m = 'Suppression impossible.';
        try {
          const b = (await response.json()) as { message?: string | string[] };
          m = Array.isArray(b?.message) ? b.message.join(', ') : b?.message || m;
        } catch {
          // Ignore a non-JSON error response.
        }
        throw new Error(m);
      }
      setSelectedProduct(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erreur API');
    }
  }

  useEffect(() => {
    if (!isReady) return;
    setLoading(true);
    void load()
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Erreur API'))
      .finally(() => setLoading(false));
  }, [isReady, user?.id, load]);

  const visible = products.filter((product) => {
    const value = query.trim().toLowerCase();
    return (
      !value ||
      `${product.name} ${product.slug} ${product.variants.map((v) => v.sku).join(' ')}`
        .toLowerCase()
        .includes(value)
    );
  });
  const selectedAvailable =
    selectedProduct?.variants.reduce(
      (sum, variant) =>
        sum +
        variant.stocks.reduce(
          (subtotal, stock) => subtotal + stock.quantityOnHand - stock.quantityReserved,
          0,
        ),
      0,
    ) ?? 0;
  const allUploads = [...generalUploads, ...colorDrafts.flatMap((group) => group.uploads)];
  const uploadDoneCount = allUploads.filter((item) => !item.uploading).length;
  const isUploadingMedia = videoUploading || allUploads.some((item) => item.uploading);
  const uploadProgressPercent =
    allUploads.length === 0 ? 100 : Math.round((uploadDoneCount / allUploads.length) * 100);
  const stockBaseSlug = (draft.slug || draft.name)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const stockVariantRows = parseSizes(draft.sizes).flatMap((size) =>
    colorDrafts.length
      ? colorDrafts.map((color) => {
          const colorSlug = color.name
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
          const sku =
            editingSkuByShape.get(variantShape(size, color.name) ?? '') ??
            `${stockBaseSlug}-${colorSlug}-${size}`.toUpperCase().slice(0, 100);
          return {
            sku,
            initial: editingStockBySku.get(sku) ?? 0,
            label: `${color.name || 'Coloris'} · pointure ${size}`,
          };
        })
      : [
          (() => {
            const sku =
              editingSkuByShape.get(variantShape(size, undefined) ?? '') ??
              `${stockBaseSlug}-${size}`.toUpperCase().slice(0, 100);
            return {
              sku,
              initial: editingStockBySku.get(sku) ?? 0,
              label: `Pointure ${size}`,
            };
          })(),
        ],
  );

  return (
    <>
      <h1 className="admin__title">Produits</h1>
      <p className="admin__sub">Catalogue chargé depuis la base de données de la boutique.</p>
      <button
        className="admin-btn admin-btn--solid"
        type="button"
        onClick={() => {
          setEditing(null);
          setStockQuantities({});
          setDraft({
            name: '',
            brand: '',
            slug: '',
            description: '',
            descriptionEn: '',
            videoUrl: '',
            price: '',
            categoryIds: [],
            tier: 'MID',
            sizes: '38, 39, 40, 41, 42',
          });
          setNewCategoryName('');
          setGeneralUploads([]);
          setColorDrafts([]);
          setKeepCurrentImages(false);
          setRemovedExisting([]);
          setShowCreate(true);
        }}
      >
        Ajouter un produit
      </button>
      {user?.roles?.includes('ADMIN') ? (
        <button
          className="admin-btn admin-btn--danger admin-btn--sm admin-products__clear"
          type="button"
          disabled={clearing || loading || products.length === 0}
          onClick={() => void clearAllProducts()}
        >
          {clearing ? 'Suppression en cours…' : 'Vider la base des articles'}
        </button>
      ) : null}
      {notice ? (
        <p className="admin-settings__saved" role="status">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p className="auth__error" role="alert">
          {error}
        </p>
      ) : null}
      <section className="admin-card">
        <header className="admin-card__head">
          <h2>
            {products.length} produit{products.length === 1 ? '' : 's'}
          </h2>
          <button
            className="admin-btn admin-btn--ghost admin-btn--sm"
            type="button"
            onClick={() =>
              void load().catch((cause: unknown) =>
                setError(cause instanceof Error ? cause.message : 'Actualisation impossible.'),
              )
            }
          >
            Actualiser
          </button>
        </header>
        <label className="admin-field">
          <span>Rechercher</span>
          <input
            className="admin-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nom, référence ou SKU"
          />
        </label>
        {loading ? (
          <p className="admin-empty">Chargement des produits…</p>
        ) : visible.length === 0 ? (
          <p className="admin-empty">
            {products.length
              ? 'Aucun résultat.'
              : 'Aucun produit enregistré dans la base de données.'}
          </p>
        ) : (
          <AdminTableScroll>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Catégories</th>
                  <th>Gamme</th>
                  <th>Prix</th>
                  <th>Variantes</th>
                  <th>Stock disponible</th>
                  <th>État / action</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((product) => {
                  const available = product.variants.reduce(
                    (sum, variant) =>
                      sum +
                      variant.stocks.reduce(
                        (subtotal, stock) =>
                          subtotal + stock.quantityOnHand - stock.quantityReserved,
                        0,
                      ),
                    0,
                  );
                  return (
                    <tr
                      key={product.id}
                      className="admin-product-row"
                      tabIndex={0}
                      aria-label={`Afficher les détails de ${product.name}`}
                      onClick={() => setSelectedProduct(product)}
                      onKeyDown={(event) => {
                        if (event.target !== event.currentTarget) return;
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setSelectedProduct(product);
                        }
                      }}
                    >
                      <td>
                        <span className="admin-product-row__identity">
                          {product.images[0] ? (
                            <img
                              className="admin-product-row__image"
                              src={productImageSource(product.images[0].url)}
                              alt={product.images[0].altText ?? product.name}
                              loading="lazy"
                            />
                          ) : (
                            <span className="admin-product-row__image admin-product-row__image--empty">
                              Image
                            </span>
                          )}
                          <span className="admin-product-row__text">
                            <strong>{product.name}</strong>
                            <small>{product.slug}</small>
                          </span>
                        </span>
                      </td>
                      <td>
                        {product.categories.map(({ category }) => category.name).join(', ') || '—'}
                      </td>
                      <td>{TIER_LABELS[product.tier.toLowerCase()] ?? product.tier}</td>
                      <td>{formatCfa(Number(product.price))}</td>
                      <td>
                        {product.variants.length} (
                        {product.variants.filter((variant) => variant.isActive).length} actives)
                      </td>
                      <td>{available}</td>
                      <td>
                        {product.status === 'ACTIVE'
                          ? 'Publié'
                          : product.status === 'DRAFT'
                            ? 'Brouillon'
                            : product.status === 'ARCHIVED'
                              ? 'Archivé'
                              : product.status}
                        {product.status === 'DRAFT' ? (
                          <p>
                            <button
                              className="admin-btn admin-btn--solid admin-btn--sm"
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                void publishProduct(product);
                              }}
                            >
                              Publier
                            </button>
                          </p>
                        ) : null}
                        {product.status === 'ACTIVE' ? (
                          <p>
                            <button
                              className="admin-btn admin-btn--ghost admin-btn--sm"
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                void unpublishProduct(product);
                              }}
                            >
                              Marquer indisponible
                            </button>
                          </p>
                        ) : null}
                        <p className="admin-product-actions">
                          <button
                            className="admin-btn admin-btn--ghost admin-btn--sm"
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              editProduct(product);
                            }}
                          >
                            Modifier
                          </button>
                          <button
                            className="admin-btn admin-btn--ghost admin-btn--sm"
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              void deleteProduct(product);
                            }}
                          >
                            Supprimer
                          </button>
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </AdminTableScroll>
        )}
      </section>
      {selectedProduct ? (
        <div
          className="admin-modal admin-product-detail-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-product-detail-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedProduct(null);
          }}
        >
          <section className="admin-product-detail">
            <header className="admin-sheet__head">
              <div>
                <h2 className="admin-sheet__title" id="admin-product-detail-title">
                  {selectedProduct.name}
                </h2>
                <p className="admin-product-detail__slug">{selectedProduct.slug}</p>
              </div>
              <button
                className="admin-btn admin-btn--solid"
                type="button"
                onClick={() => editProduct(selectedProduct)}
              >
                Modifier
              </button>
              <button
                className="admin-btn admin-btn--ghost"
                type="button"
                onClick={() => setSelectedProduct(null)}
              >
                Fermer
              </button>
            </header>

            <div className="admin-product-detail__layout">
              <div className="admin-product-detail__gallery">
                {selectedProduct.images.length ? (
                  selectedProduct.images.map((image, index) => (
                    <img
                      key={`${image.url}-${index}`}
                      className={
                        index === 0
                          ? 'admin-product-detail__image'
                          : 'admin-product-detail__image-thumb'
                      }
                      src={productImageSource(image.url)}
                      alt={image.altText ?? `${selectedProduct.name} — image ${index + 1}`}
                    />
                  ))
                ) : (
                  <div className="admin-product-detail__image admin-product-detail__image--empty">
                    Aucune image enregistrée
                  </div>
                )}
              </div>

              <div className="admin-product-detail__content">
                <dl className="admin-product-detail__facts">
                  <div>
                    <dt>Gamme</dt>
                    <dd>
                      {TIER_LABELS[selectedProduct.tier.toLowerCase()] ?? selectedProduct.tier}
                    </dd>
                  </div>
                  <div>
                    <dt>Prix</dt>
                    <dd>{formatCfa(Number(selectedProduct.price))}</dd>
                  </div>
                  <div>
                    <dt>État</dt>
                    <dd>
                      {selectedProduct.status === 'ACTIVE'
                        ? 'Publié'
                        : selectedProduct.status === 'DRAFT'
                          ? 'Brouillon'
                          : selectedProduct.status === 'ARCHIVED'
                            ? 'Archivé'
                            : selectedProduct.status}
                    </dd>
                  </div>
                  <div>
                    <dt>Catégories</dt>
                    <dd>
                      {selectedProduct.categories.map(({ category }) => category.name).join(', ') ||
                        'Aucune catégorie'}
                    </dd>
                  </div>
                  <div>
                    <dt>Stock disponible</dt>
                    <dd>{selectedAvailable}</dd>
                  </div>
                </dl>

                <div className="admin-product-detail__section">
                  <h3>Description</h3>
                  <p>{selectedProduct.description || 'Aucune description enregistrée.'}</p>
                </div>

                <div className="admin-product-detail__section">
                  <h3>Variantes ({selectedProduct.variants.length})</h3>
                  {selectedProduct.variants.length ? (
                    <ul className="admin-product-detail__variants">
                      {selectedProduct.variants.map((variant) => (
                        <li key={variant.id}>
                          <span>{variant.name}</span>
                          <small>{variant.sku}</small>
                          {!variant.isActive ? <small>Inactive</small> : null}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>Aucune variante enregistrée.</p>
                  )}
                </div>
              </div>
            </div>

            <footer className="admin-product-detail__actions">
              {selectedProduct.status === 'DRAFT' ? (
                <button
                  className="admin-btn admin-btn--solid"
                  type="button"
                  onClick={() => void publishProduct(selectedProduct)}
                >
                  Publier
                </button>
              ) : null}
              {selectedProduct.status === 'ACTIVE' ? (
                <button
                  className="admin-btn admin-btn--ghost"
                  type="button"
                  onClick={() => void unpublishProduct(selectedProduct)}
                >
                  Marquer indisponible
                </button>
              ) : null}
              <>
                <button
                  className="admin-btn admin-btn--ghost"
                  type="button"
                  onClick={() => editProduct(selectedProduct)}
                >
                  Modifier
                </button>
                <button
                  className="admin-btn admin-btn--ghost"
                  type="button"
                  onClick={() => void deleteProduct(selectedProduct)}
                >
                  Supprimer
                </button>
              </>
            </footer>
          </section>
        </div>
      ) : null}
      {showCreate ? (
        <div
          className="admin-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-product-title"
        >
          <form
            className="admin-sheet admin-sheet--narrow"
            onSubmit={(event) => void createProduct(event)}
          >
            <header className="admin-sheet__head">
              <h2 className="admin-sheet__title" id="create-product-title">
                {editing ? 'Modifier le produit' : 'Ajouter un produit'}
              </h2>
              <button
                className="admin-btn admin-btn--ghost"
                type="button"
                onClick={() => setShowCreate(false)}
              >
                Fermer
              </button>
            </header>
            {error ? (
              <p className="auth__error" role="alert">
                {error}
              </p>
            ) : null}
            <label className="admin-field">
              <span>Nom *</span>
              <input
                className="admin-input"
                required
                value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              />
            </label>
            <label className="admin-field">
              <span>Marque</span>
              <input
                className="admin-input"
                list="admin-brand-options"
                maxLength={120}
                value={draft.brand}
                onChange={(event) => setDraft({ ...draft, brand: event.target.value })}
                placeholder="Ex. Nike, Adidas…"
              />
              <datalist id="admin-brand-options">
                {brandOptions.map((brand) => (
                  <option key={brand} value={brand} />
                ))}
              </datalist>
            </label>
            <label className="admin-field">
              <span>Slug (facultatif)</span>
              <input
                className="admin-input"
                value={draft.slug}
                onChange={(event) => setDraft({ ...draft, slug: event.target.value })}
                placeholder="généré depuis le nom"
              />
            </label>
            <label className="admin-field">
              <span>Description</span>
              <textarea
                className="admin-input"
                value={draft.description}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
              />
            </label>
            <label className="admin-field">
              <span>Description en anglais (facultatif — traduite automatiquement si vide)</span>
              <textarea
                className="admin-input"
                value={draft.descriptionEn}
                onChange={(event) => setDraft({ ...draft, descriptionEn: event.target.value })}
                placeholder="The shoe combines premium leather with a comfortable sole…"
              />
            </label>
            <label className="admin-field">
              <span>Prix en XAF *</span>
              <input
                className="admin-input"
                type="number"
                min="0"
                step="1"
                required
                value={draft.price}
                onChange={(event) => setDraft({ ...draft, price: event.target.value })}
              />
            </label>
            <label className="admin-field">
              <span>Gamme du produit</span>
              <select
                className="admin-select"
                value={draft.tier}
                onChange={(event) =>
                  setDraft({ ...draft, tier: event.target.value as Product['tier'] })
                }
              >
                <option value="ENTRY">Entrée de gamme</option>
                <option value="MID">Milieu de gamme</option>
                <option value="HIGH">Haut de gamme · certifié bleu</option>
                <option value="PREMIUM">Premium · certifié or</option>
              </select>
            </label>
            <fieldset className="admin-field" aria-label="Catégories du produit">
              <legend>Catégories</legend>
              <p className="admin-sub">
                Cochez une ou plusieurs catégories. Elles servent au filtrage de la boutique.
              </p>
              <div className="admin-chips">
                {categories.map((category) => {
                  const checked = draft.categoryIds.includes(category.id);
                  return (
                    <label key={category.id} className={`admin-chip${checked ? ' is-active' : ''}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setDraft((prev) => ({
                            ...prev,
                            categoryIds: checked
                              ? prev.categoryIds.filter((id) => id !== category.id)
                              : [...prev.categoryIds, category.id],
                          }))
                        }
                      />
                      {category.name}
                    </label>
                  );
                })}
              </div>
              <div className="admin-inline-add">
                <input
                  className="admin-input"
                  value={newCategoryName}
                  onChange={(event) => setNewCategoryName(event.target.value)}
                  placeholder="Nouvelle catégorie (ex. Talons)"
                  maxLength={60}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      void addCategory();
                    }
                  }}
                />
                <button
                  className="admin-btn"
                  type="button"
                  disabled={!newCategoryName.trim()}
                  onClick={() => void addCategory()}
                >
                  Ajouter la catégorie
                </button>
              </div>
            </fieldset>
            <label className="admin-field">
              <span>Pointures (séparées par des virgules ou en plage, ex. 36, 37 ou 36-41) *</span>
              <input
                className="admin-input"
                required
                value={draft.sizes}
                onChange={(event) => setDraft({ ...draft, sizes: event.target.value })}
              />
            </label>
            <fieldset className="admin-stock-entry">
              <legend>Stock disponible</legend>
              <p className="admin-sub">
                {editing
                  ? 'Modifiez la quantité disponible par pointure et coloris. Un mouvement de stock est enregistré pour chaque écart. Vous pouvez aussi passer par la page Stock.'
                  : 'Saisissez la quantité initiale pour chaque pointure et coloris. Elle sera gérée en interne et ne sera pas affichée aux clients.'}
              </p>
              {warehouses.length ? (
                <label className="admin-field">
                  <span>Entrepôt (facultatif)</span>
                  <select
                    className="admin-select"
                    value={warehouseId}
                    onChange={(event) => setWarehouseId(event.target.value)}
                  >
                    {editing ? <option value="">Entrepôt actuel</option> : null}
                    {warehouses.map((warehouse) => (
                      <option key={warehouse.id} value={warehouse.id}>
                        {warehouse.name} · {warehouse.city}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p className="admin-sub">
                  Aucun entrepôt actif. Le produit sera enregistré sans stock initial ; vous
                  pourrez ajouter le stock plus tard dans la page Stock.
                </p>
              )}
              <div className="admin-stock-entry__grid">
                {stockVariantRows.map((row) => (
                  <label className="admin-field" key={row.sku}>
                    <span>{row.label}</span>
                    <input
                      className="admin-input"
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      value={stockQuantities[row.sku] ?? String(row.initial)}
                      onChange={(event) =>
                        setStockQuantities((current) => ({
                          ...current,
                          [row.sku]: event.target.value,
                        }))
                      }
                    />
                  </label>
                ))}
              </div>
            </fieldset>
            <section className="admin-field" aria-label="Coloris du produit">
              <span>Coloris et images associées</span>
              <p className="admin-sub">
                Chaque coloris génère ses variantes de pointure. Sur la fiche, le client pourra
                choisir une couleur puis parcourir ses photos.
              </p>
              {colorDrafts.map((group, groupIndex) => (
                <fieldset className="admin-color-group" key={groupIndex}>
                  <legend>Coloris {groupIndex + 1}</legend>
                  <div className="admin-color-group__fields">
                    <label className="admin-field">
                      <span>Nom de la couleur</span>
                      <select
                        className="admin-select"
                        value={group.name}
                        onChange={(event) => {
                          const value = event.target.value;
                          const option = COLOR_OPTIONS.find((color) => color.name === value);
                          setColorDrafts((current) =>
                            current.map((item, index) =>
                              index === groupIndex
                                ? {
                                    ...item,
                                    name: value,
                                    ...(option ? { hex: option.hex } : {}),
                                  }
                                : item,
                            ),
                          );
                        }}
                      >
                        <option value="">Choisir une couleur</option>
                        {!COLOR_OPTIONS.some((color) => color.name === group.name) && group.name ? (
                          <option value={group.name}>{group.name}</option>
                        ) : null}
                        {COLOR_OPTIONS.map((color) => (
                          <option key={color.name} value={color.name}>
                            {tv(color.name)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="admin-field admin-color-group__picker">
                      <span>Nuance</span>
                      <input
                        type="color"
                        value={group.hex}
                        aria-label={`Nuance du coloris ${group.name || groupIndex + 1}`}
                        onChange={(event) =>
                          setColorDrafts((current) =>
                            current.map((item, index) =>
                              index === groupIndex ? { ...item, hex: event.target.value } : item,
                            ),
                          )
                        }
                      />
                    </label>
                    <button
                      className="admin-btn admin-btn--ghost"
                      type="button"
                      onClick={() =>
                        setColorDrafts((current) =>
                          current.filter((_, index) => index !== groupIndex),
                        )
                      }
                    >
                      Retirer
                    </button>
                  </div>
                  <label className="admin-field">
                    <span>Photos de ce coloris (jusqu’à 8 images au total par produit)</span>
                    <input
                      className="admin-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif"
                      multiple
                      onChange={(event) => {
                        const files = Array.from(event.target.files ?? []);
                        event.target.value = '';
                        if (!files.length) {
                          setColorDrafts((current) =>
                            current.map((item, index) =>
                              index === groupIndex ? { ...item, uploads: [] } : item,
                            ),
                          );
                          return;
                        }
                        if (files.some((file) => file.size > 5 * 1024 * 1024)) {
                          setError('Chaque image doit faire 5 Mo maximum.');
                          return;
                        }
                        startImageUploads(files, groupIndex);
                      }}
                    />
                  </label>
                  <div className="admin-color-group__previews">
                    {existingImages
                      .filter((image) => image.colorName === group.name)
                      .map((image, index) => (
                        <div className="admin-upload" key={`${image.url}-${index}`}>
                          <img
                            src={productImageSource(image.url)}
                            alt={image.altText ?? group.name}
                            width={80}
                            height={80}
                          />
                          <button
                            className="admin-upload__remove"
                            type="button"
                            aria-label="Retirer cette image existante"
                            title="Remplacer ou retirer cette image"
                            onClick={() =>
                              setRemovedExisting((current) => [
                                ...current,
                                imageKey(image),
                              ])
                            }
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    {group.uploads.map((item, index) => (
                      <div className="admin-upload" key={item.id}>
                        <img
                          src={item.preview}
                          alt={`${group.name} ${index + 1}`}
                          width={80}
                          height={80}
                        />
                        {item.uploading ? (
                          <span className="admin-upload__status">Envoi…</span>
                        ) : item.error ? (
                          <span className="admin-upload__status admin-upload__status--error">
                            Échec
                          </span>
                        ) : (
                          <span className="admin-upload__status admin-upload__status--done">
                            Prête
                          </span>
                        )}
                        <button
                          className="admin-upload__remove"
                          type="button"
                          aria-label="Retirer cette image"
                          onClick={() => removePendingImage(groupIndex, item.id)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </fieldset>
              ))}
              <button
                className="admin-btn admin-btn--ghost"
                type="button"
                onClick={() =>
                  setColorDrafts((current) => [
                    ...current,
                    { name: '', hex: '#808080', uploads: [] },
                  ])
                }
              >
                Ajouter un coloris
              </button>
            </section>
            <section className="admin-field" aria-label="Vidéo du produit">
              <span>Vidéo du produit (facultatif)</span>
              <p className="admin-sub">
                MP4, WebM ou MOV (60 Mo maximum). La vidéo est convertie en MP4 H.264/AAC lisible
                par tous les navigateurs et la PWA.
              </p>
              <input
                className="admin-input"
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/x-matroska"
                onChange={(event) => void handleVideoUpload(event)}
                disabled={videoUploading}
              />
              {videoUploading ? (
                <p className="admin-sub">Conversion de la vidéo en cours…</p>
              ) : null}
              {draft.videoUrl ? (
                <div className="admin-video-preview">
                  <video src={draft.videoUrl} controls playsInline muted preload="metadata" />
                  <button
                    className="admin-btn"
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, videoUrl: '' }))}
                  >
                    Retirer la vidéo
                  </button>
                </div>
              ) : null}
            </section>
            <label className="admin-field">
              <span>Photos sans coloris spécifique (facultatif)</span>
              <input
                className="admin-input"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif"
                multiple
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.value = '';
                  if (!files.length) {
                    setGeneralUploads([]);
                    return;
                  }
                  if (files.some((file) => file.size > 5 * 1024 * 1024)) {
                    setError('Chaque image doit faire 5 Mo maximum.');
                    return;
                  }
                  startImageUploads(files, 'general');
                }}
              />
            </label>
            {editing?.images.length ? (
              <label
                className="admin-field"
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
              >
                <input
                  type="checkbox"
                  checked={keepCurrentImages}
                  onChange={(event) => setKeepCurrentImages(event.target.checked)}
                />
                <span>Conserver les images actuelles en ajoutant les nouvelles</span>
              </label>
            ) : null}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {existingImages
                .filter((image) => !image.colorName)
                .map((image, index) => (
                  <div className="admin-upload" key={`${image.url}-${index}`}>
                    <img
                      src={productImageSource(image.url)}
                      alt={image.altText ?? `Image actuelle ${index + 1}`}
                      width={96}
                      height={96}
                      style={{ objectFit: 'cover', borderRadius: 12 }}
                    />
                    <button
                      className="admin-upload__remove"
                      type="button"
                      aria-label="Retirer cette image existante"
                      title="Remplacer ou retirer cette image"
                      onClick={() =>
                        setRemovedExisting((current) => [...current, imageKey(image)])
                      }
                    >
                      ×
                    </button>
                  </div>
                ))}
              {generalUploads.map((item, index) => (
                <div className="admin-upload" key={item.id}>
                  <img
                    src={item.preview}
                    alt={`Nouvelle image ${index + 1}`}
                    width={96}
                    height={96}
                    style={{ objectFit: 'cover', borderRadius: 12 }}
                  />
                  {item.uploading ? (
                    <span className="admin-upload__status">Envoi…</span>
                  ) : item.error ? (
                    <span className="admin-upload__status admin-upload__status--error">Échec</span>
                  ) : (
                    <span className="admin-upload__status admin-upload__status--done">Prête</span>
                  )}
                  <button
                    className="admin-upload__remove"
                    type="button"
                    aria-label="Retirer cette image"
                    onClick={() => removePendingImage('general', item.id)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            {isUploadingMedia ? (
              <div className="admin-upload-progress" role="status" aria-live="polite">
                <div className="admin-upload-progress__track">
                  <div
                    className="admin-upload-progress__bar"
                    style={{ width: `${uploadProgressPercent}%` }}
                  />
                </div>
                <p className="admin-sub">
                  Téléversement et conversion en cours…{' '}
                  {allUploads.length
                    ? `${uploadDoneCount}/${allUploads.length} image${allUploads.length > 1 ? 's' : ''}`
                    : ''}
                  {videoUploading ? ' · vidéo' : ''}
                </p>
              </div>
            ) : null}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                className="admin-btn admin-btn--ghost"
                type="button"
                onClick={() => {
                  if (editing) {
                    editProduct(editing);
                  } else {
                    setShowCreate(false);
                  }
                }}
              >
                {editing ? 'Annuler les modifications' : 'Annuler'}
              </button>
              <button
                className="admin-btn admin-btn--solid"
                type="submit"
                disabled={creating || isUploadingMedia}
              >
                {creating
                  ? 'Enregistrement…'
                  : isUploadingMedia
                    ? 'Téléversement en cours…'
                    : editing
                      ? 'Enregistrer les modifications'
                      : 'Créer le produit'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
