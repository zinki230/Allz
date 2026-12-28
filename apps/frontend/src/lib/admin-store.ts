'use client';

import { useSyncExternalStore } from 'react';
import seed from '@/data/catalog.json';
import { rememberAccount } from '@/lib/session';

/**
 * Backoffice — stockage local de démonstration.
 *
 * Les produits, commandes, clients et réglages sont conservés dans
 * `localStorage` pour que les écrans admin soient utilisables sans backend.
 * Quand l'API backoffice sera disponible (rôles ADMIN, PRODUCT_MANAGER,
 * ORDER_MANAGER côté NestJS), remplacer les actions par les appels
 * `@allz/api-client` — voir docs/frontend/backoffice.md.
 */

export type AdminProduct = {
  id: string;
  name: string;
  description: string;
  category: 'Homme' | 'Femme' | 'Enfant';
  collection?: string;
  priceCfa: number;
  quantity: number;
  sizes: number[];
  image: string;
  gallery?: string[];
  video?: string;
  types: string[];
  rating: number;
  reviews: number;
  tier?: string;
};

export type OrderStatus = 'attente' | 'expedie' | 'livre' | 'echec';

export type AdminOrder = {
  id: string;
  product: string;
  customer?: string;
  phone?: string;
  city?: string;
  neighborhood?: string;
  date: string;
  priceCfa: number;
  payment: string;
  status: OrderStatus;
  /** E-mail du livreur qui a pris en charge la commande. */
  courier?: string;
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  orders: number;
  totalSpent: number;
  suspended: boolean;
};

export type StaffRole = 'admin' | 'livreur' | 'comptable' | 'affilie';

export type StaffAccount = {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  city?: string;
  createdAt: string;
};

export const STAFF_ROLES: Array<{ value: StaffRole; label: string }> = [
  { value: 'admin', label: 'Admin' },
  { value: 'livreur', label: 'Livreur' },
  { value: 'comptable', label: 'Comptable' },
  { value: 'affilie', label: 'Affilié (dropshippeur)' },
];

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  admin: 'Admin',
  livreur: 'Livreur',
  comptable: 'Comptable',
  affilie: 'Affilié (dropshippeur)',
};

export const ADMIN_TIERS: Array<{ value: NonNullable<AdminProduct['tier']>; label: string }> = [
  { value: 'entree', label: 'Entrée de gamme' },
  { value: 'milieu', label: 'Milieu de gamme' },
  { value: 'haut', label: 'Haut de gamme' },
  { value: 'ultra', label: 'Ultra haut de gamme' },
];

export const TIER_LABELS: Record<string, string> = {
  entree: 'Entrée de gamme',
  milieu: 'Milieu de gamme',
  haut: 'Haut de gamme',
  ultra: 'Ultra haut de gamme',
};

export type AdminSettings = {
  storeName: string;
  deliveryFee: number;
  promoCode: string;
  promoPercent: number;
  whatsapp: string;
  /** Récapitulatif annuel envoyé par e-mail à chaque client (traitement backend). */
  yearlyRecap: boolean;
};

export type AdminState = {
  products: AdminProduct[];
  orders: AdminOrder[];
  users: AdminUser[];
  staff: StaffAccount[];
  settings: AdminSettings;
};

export const ADMIN_CATEGORIES: AdminProduct['category'][] = ['Homme', 'Femme', 'Enfant'];
export const ADMIN_SIZES = [35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46];

const KEY = 'allz_admin_state_v1';
const EVENT = 'allz:admin';

let seedCache: AdminState | null = null;
let seedRaw = '';

function buildSeed(): AdminState {
  const products: AdminProduct[] = (
    seed.products as Array<{
      id: string;
      name: string;
      priceCfa: number;
      image: string;
      description?: { fr: string };
      rating: number;
      reviews: number;
      categories: string[];
      types: string[];
      sizes: number[];
      tier?: string;
    }>
  ).map((product, index) => ({
    id: product.id,
    name: product.name,
    description: product.description?.fr ?? '',
    category: (product.categories[0] as AdminProduct['category']) ?? 'Homme',
    priceCfa: product.priceCfa,
    quantity: [132, 64, 0, 28, 46, 18][index] ?? 20,
    sizes: product.sizes,
    image: product.image,
    types: product.types,
    rating: product.rating,
    reviews: product.reviews,
    ...(product.tier ? { tier: product.tier } : {}),
  }));

  const orders: AdminOrder[] = [
    {
      id: '#24007659',
      product: 'Air Jordan 1',
      date: '22/11/2026',
      priceCfa: 18300,
      payment: 'Orange Money',
      status: 'livre',
    },
    {
      id: '#24007658',
      product: 'Slip-on',
      date: '05/10/2026',
      priceCfa: 12300,
      payment: 'Mobile Money',
      status: 'attente',
    },
    {
      id: '#24007657',
      product: 'Air Jordan 1',
      date: '13/06/2026',
      priceCfa: 18300,
      payment: 'Carte',
      status: 'echec',
    },
    {
      id: '#24007656',
      product: 'Air Force 1',
      date: '02/06/2026',
      priceCfa: 15000,
      payment: 'Orange Money',
      status: 'expedie',
    },
    {
      id: '#24007655',
      product: 'Double monk',
      date: '28/05/2026',
      priceCfa: 19300,
      payment: 'Mobile Money',
      status: 'livre',
    },
    {
      id: '#24007654',
      product: 'Berwick',
      date: '21/05/2026',
      priceCfa: 18500,
      payment: 'Carte',
      status: 'attente',
    },
    {
      id: '#24007653',
      product: 'Sneakers',
      date: '14/05/2026',
      priceCfa: 19300,
      payment: 'Orange Money',
      status: 'livre',
    },
  ];

  const users: AdminUser[] = [
    {
      id: 'u1',
      name: 'Richard',
      email: 'richardtchongou@gmail.com',
      orders: 10,
      totalSpent: 67350,
      suspended: false,
    },
    {
      id: 'u2',
      name: 'Joseph',
      email: 'ratillonjoseph@gmail.com',
      orders: 22,
      totalSpent: 104350,
      suspended: false,
    },
    {
      id: 'u3',
      name: 'Emmanuelle',
      email: 'emmanuelleltchofa@gmail.com',
      orders: 2,
      totalSpent: 33202,
      suspended: false,
    },
    {
      id: 'u4',
      name: 'Franck',
      email: 'franckzame@gmail.com',
      orders: 15,
      totalSpent: 97725,
      suspended: false,
    },
    {
      id: 'u5',
      name: 'Aïcha',
      email: 'aicha.mbarga@gmail.com',
      orders: 5,
      totalSpent: 44100,
      suspended: false,
    },
  ];

  const checkout = seed.checkout as {
    deliveryFee: number;
    promo: { code: string; percent: number };
  };

  const staff: StaffAccount[] = [
    {
      id: 'admin@allz.cm',
      name: 'Franck ZAME',
      email: 'admin@allz.cm',
      role: 'admin',
      createdAt: '19/12/2026',
    },
  ];

  return {
    products,
    orders,
    users,
    staff,
    settings: {
      storeName: 'Allz',
      deliveryFee: checkout?.deliveryFee ?? 1500,
      promoCode: checkout?.promo?.code ?? 'ALLZ15',
      promoPercent: checkout?.promo?.percent ?? 15,
      whatsapp: '+237 6 74 00 00 00',
      yearlyRecap: true,
    },
  };
}

function seedState(): AdminState {
  if (!seedCache) {
    seedCache = buildSeed();
    seedRaw = JSON.stringify(seedCache);
  }
  return seedCache;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function snapshot(): string {
  return window.localStorage.getItem(KEY) ?? seedRaw;
}

function serverSnapshot(): string {
  return seedRaw;
}

/** Complète un état enregistré par une version plus ancienne (comptes, réglages). */
function normalizeAdminState(state: Partial<AdminState>): AdminState {
  const base = seedState();
  return {
    products: state.products ?? base.products,
    orders: state.orders ?? base.orders,
    users: state.users ?? base.users,
    staff: state.staff ?? base.staff,
    settings: { ...base.settings, ...(state.settings ?? {}) },
  };
}

export function readAdminState(): AdminState {
  if (typeof window === 'undefined') return seedState();
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? normalizeAdminState(JSON.parse(raw) as Partial<AdminState>) : seedState();
  } catch {
    return seedState();
  }
}

function writeAdminState(state: AdminState): void {
  window.localStorage.setItem(KEY, JSON.stringify(state));
  window.dispatchEvent(new Event(EVENT));
}

export function useAdminState(): AdminState {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  try {
    return normalizeAdminState(JSON.parse(raw) as Partial<AdminState>);
  } catch {
    return seedState();
  }
}

export function resetAdminState(): void {
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function addAdminProduct(input: {
  name: string;
  description: string;
  category: AdminProduct['category'];
  collection?: string;
  types?: string[];
  priceCfa: number;
  quantity: number;
  sizes: number[];
  image: string;
  gallery?: string[];
  video?: string;
  tier: NonNullable<AdminProduct['tier']>;
}): AdminProduct {
  const state = readAdminState();
  const base = slugify(input.name) || 'produit';
  let id = base;
  let n = 2;
  while (state.products.some((p) => p.id === id)) {
    id = `${base}-${n}`;
    n += 1;
  }
  const product: AdminProduct = {
    id,
    name: input.name,
    description: input.description,
    category: input.category,
    collection: input.collection ?? 'Chaussures',
    priceCfa: input.priceCfa,
    quantity: input.quantity,
    sizes: input.sizes,
    image: input.image,
    ...(input.gallery?.length ? { gallery: input.gallery } : {}),
    ...(input.video ? { video: input.video } : {}),
    types: input.types ?? [],
    rating: 0,
    reviews: 0,
    tier: input.tier,
  };
  writeAdminState({ ...state, products: [product, ...state.products] });
  return product;
}

/** Met à jour le stock d'un produit (0 = indisponible). */
export function setProductStock(id: string, quantity: number): void {
  const state = readAdminState();
  const clean = Math.max(0, Math.floor(Number.isFinite(quantity) ? quantity : 0));
  writeAdminState({
    ...state,
    products: state.products.map((product) =>
      product.id === id ? { ...product, quantity: clean } : product,
    ),
  });
}

export function removeAdminProducts(ids: string[]): void {
  const state = readAdminState();
  writeAdminState({ ...state, products: state.products.filter((p) => !ids.includes(p.id)) });
}

export function addAdminOrder(order: {
  product: string;
  customer?: string;
  phone?: string;
  city?: string;
  neighborhood?: string;
  priceCfa: number;
  payment: string;
}): AdminOrder {
  const state = readAdminState();
  const created: AdminOrder = {
    id: `#${Date.now()}`,
    product: order.product,
    date: new Date().toLocaleDateString('fr-FR'),
    priceCfa: order.priceCfa,
    payment: order.payment,
    status: 'attente',
    ...(order.customer ? { customer: order.customer } : {}),
    ...(order.phone ? { phone: order.phone } : {}),
    ...(order.city ? { city: order.city } : {}),
    ...(order.neighborhood ? { neighborhood: order.neighborhood } : {}),
  };
  writeAdminState({ ...state, orders: [created, ...state.orders] });
  return created;
}

export function setOrderStatus(id: string, status: OrderStatus): void {
  const state = readAdminState();
  writeAdminState({
    ...state,
    orders: state.orders.map((order) => (order.id === id ? { ...order, status } : order)),
  });
}

/** Attribue une commande à un livreur (démo locale). */
export function assignOrderToCourier(id: string, courierEmail: string): void {
  const state = readAdminState();
  writeAdminState({
    ...state,
    orders: state.orders.map((order) =>
      order.id === id ? { ...order, courier: courierEmail, status: 'expedie' } : order,
    ),
  });
}

/** Retrouve un compte à privilèges par e-mail. */
export function findStaffByEmail(email: string): StaffAccount | null {
  const state = readAdminState();
  return (
    state.staff.find((member) => member.email.toLowerCase() === email.trim().toLowerCase()) ?? null
  );
}

export function toggleUserSuspended(id: string): void {
  const state = readAdminState();
  writeAdminState({
    ...state,
    users: state.users.map((user) =>
      user.id === id ? { ...user, suspended: !user.suspended } : user,
    ),
  });
}

export function saveAdminSettings(settings: AdminSettings): void {
  const state = readAdminState();
  writeAdminState({ ...state, settings });
}

/** Ajoute un compte à privilèges. Retourne le message d'erreur, ou null. */
export function addStaffAccount(input: {
  name: string;
  email: string;
  role: StaffRole;
  city?: string;
}): string | null {
  const state = readAdminState();
  const email = input.email.trim().toLowerCase();
  if (state.staff.some((member) => member.email.toLowerCase() === email)) {
    return 'Cet e-mail a déjà un compte à privilèges.';
  }
  if (state.users.some((user) => user.email.toLowerCase() === email)) {
    return 'Cet e-mail est déjà utilisé par un client.';
  }
  const account: StaffAccount = {
    id: `${email}-${Date.now()}`,
    name: input.name.trim(),
    email,
    role: input.role,
    ...(input.city ? { city: input.city } : {}),
    createdAt: new Date().toLocaleDateString('fr-FR'),
  };
  writeAdminState({ ...state, staff: [...state.staff, account] });
  rememberAccount(
    email,
    'allz2026',
    input.name.trim(),
    input.role === 'affilie' ? 'affilie' : input.role,
    true,
  );
  return null;
}

/** Supprime un compte à privilèges (jamais le compte administrateur principal). */
export function removeStaffAccount(id: string): boolean {
  const state = readAdminState();
  const target = state.staff.find((member) => member.id === id);
  if (!target || target.email === 'admin@allz.cm') return false;
  writeAdminState({ ...state, staff: state.staff.filter((member) => member.id !== id) });
  return true;
}
