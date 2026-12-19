'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import ProductFormModal from '@/components/admin/ProductFormModal';
import { useDebouncedValue } from '@/lib/hooks';
import StatusModal from '@/components/admin/StatusModal';
import { formatCfa } from '@/lib/catalog';
import {
  ADMIN_CATEGORIES,
  TIER_LABELS,
  removeAdminProducts,
  setProductStock,
  useAdminState,
  type AdminProduct,
} from '@/lib/admin-store';

function StockControl({ product }: { product: AdminProduct }) {
  const [value, setValue] = useState(String(product.quantity));
  const [optimistic, setOptimistic] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setValue(String(product.quantity));
  }, [product.quantity]);

  const quantity = optimistic ?? product.quantity;

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = Math.max(0, Math.floor(Number(value)));
    if (!Number.isFinite(next)) return;
    setOptimistic(next);
    setSaved(false);
    try {
      setProductStock(product.id, next);
      setOptimistic(null);
      setSaved(true);
    } catch {
      setOptimistic(null);
    }
  }

  return (
    <div className="admin-stock-edit">
      <span className={`admin-stock-tag${quantity > 0 ? ' is-ok' : ' is-ko'}`}>
        {quantity > 0 ? `Disponible — ${quantity} en stock` : 'Indisponible (rupture)'}
      </span>
      <form className="admin-stock-form" onSubmit={save}>
        <input
          type="number"
          min={0}
          value={value}
          aria-label={`Stock de ${product.name}`}
          onChange={(event) => {
            setValue(event.target.value);
            setSaved(false);
          }}
        />
        <button className="admin-btn admin-btn--ghost admin-btn--sm" type="submit">
          {saved ? 'Enregistré' : 'Stock'}
        </button>
      </form>
    </div>
  );
}

export default function AdminProducts() {
  const searchParams = useSearchParams();
  const query = (searchParams.get('q') ?? '').trim().toLowerCase();
  const appliedQuery = useDebouncedValue(query, 200);
  const searching = query !== appliedQuery;
  const { products } = useAdminState();

  const [category, setCategory] = useState<AdminProduct['category']>('Homme');
  const [menuOpen, setMenuOpen] = useState(false);
  const [modal, setModal] = useState<'add' | 'remove' | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  // Optimiste : les produits retirés disparaissent tout de suite de la grille.
  const [removed, setRemoved] = useState<string[]>([]);
  const [status, setStatus] = useState<{ ok: boolean; title: string } | null>(null);

  const visible = products.filter(
    (product) =>
      product.category === category &&
      !removed.includes(product.id) &&
      (!appliedQuery || product.name.toLowerCase().includes(appliedQuery)),
  );

  function toggleSelected(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function handleRemove() {
    if (selected.length === 0) {
      setStatus({ ok: false, title: 'Aucun produit sélectionné' });
      return;
    }
    const ids = selected;
    setRemoved((prev) => [...prev, ...ids]);
    setSelected([]);
    setModal(null);
    try {
      removeAdminProducts(ids);
      setStatus({ ok: true, title: 'Produit retiré avec succès' });
    } catch {
      setRemoved((prev) => prev.filter((id) => !ids.includes(id)));
      setStatus({ ok: false, title: 'Échec du retrait' });
    }
  }

  return (
    <>
      <h1 className="admin__title">Voici vos différents produits</h1>

      <div className="admin-toolbar">
        <div className="admin-tabs" role="tablist" aria-label="Catégories">
          {ADMIN_CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={category === item}
              className={`admin-tab${category === item ? ' is-active' : ''}`}
              onClick={() => {
                setCategory(item);
                setMenuOpen(false);
              }}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="admin-menu">
          <button
            className="admin-menu__btn"
            type="button"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label="Actions sur les produits"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx={12} cy={5} r={2} />
              <circle cx="12" cy="12" r="2" />
              <circle cx="12" cy="19" r="2" />
            </svg>
          </button>
          {menuOpen ? (
            <div className="admin-menu__list" role="menu">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  setModal('add');
                }}
              >
                Ajouter des produits
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  setSelected([]);
                  setModal('remove');
                }}
              >
                Retirer des produits
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {searching ? (
        <div className="admin-products" aria-busy="true">
          {Array.from({ length: 6 }, (_, i) => (
            <div className="admin-product" key={i} aria-hidden="true">
              <div className="skeleton admin-product__media" />
              <div className="skeleton skeleton-line skeleton-line--title" />
              <div className="skeleton skeleton-line skeleton-line--meta" />
              <div className="skeleton skeleton-line skeleton-line--price" />
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <p className="admin-empty">Aucun produit dans cette catégorie.</p>
      ) : (
        <div className="admin-products">
          {visible.map((product) => (
            <article className="admin-product" key={product.id}>
              <div className="admin-product__media">
                <img
                  src={product.image}
                  alt={product.name}
                  width={320}
                  height={320}
                  loading="lazy"
                />
              </div>
              <h2 className="admin-product__name">{product.name}</h2>
              <p className="admin-product__meta">
                {product.types.length > 0 ? product.types.join(' · ') : product.category}
                <br />
                Pointure {product.sizes[0] ?? '-'}-{product.sizes[product.sizes.length - 1] ?? '-'}
                <br />
                Gamme : {TIER_LABELS[product.tier ?? ''] ?? 'Non définie'}
              </p>
              <div className="admin-product__row">
                <strong>{formatCfa(product.priceCfa)}</strong>
                <span>
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" />
                  </svg>
                  {String(product.rating).replace('.', ',')} ({product.reviews})
                </span>
              </div>
              <StockControl product={product} />
            </article>
          ))}
        </div>
      )}

      {modal === 'add' ? (
        <ProductFormModal
          onClose={() => setModal(null)}
          onSaved={(ok) => {
            setModal(null);
            setStatus({
              ok,
              title: ok ? 'Produit ajouté avec succès' : "Échec de l'ajout",
            });
          }}
        />
      ) : null}

      {modal === 'remove' ? (
        <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="remove-title">
          <div className="admin-sheet admin-sheet--narrow">
            <header className="admin-sheet__head">
              <button
                className="admin-sheet__back"
                type="button"
                onClick={() => setModal(null)}
                aria-label="Fermer"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 12H5M11 6l-6 6 6 6" />
                </svg>
              </button>
              <h2 className="admin-sheet__title" id="remove-title">
                Retirer des produits
              </h2>
              <div className="admin-sheet__actions">
                <button
                  className="admin-btn admin-btn--ghost"
                  type="button"
                  onClick={() => setModal(null)}
                >
                  Annuler
                </button>
                <button className="admin-btn admin-btn--solid" type="button" onClick={handleRemove}>
                  Retirer ({selected.length})
                </button>
              </div>
            </header>

            {visible.length === 0 ? (
              <p className="admin-empty">Aucun produit dans cette catégorie.</p>
            ) : (
              <ul className="admin-remove-list">
                {visible.map((product) => (
                  <li key={product.id}>
                    <label className="admin-remove-item">
                      <input
                        type="checkbox"
                        checked={selected.includes(product.id)}
                        onChange={() => toggleSelected(product.id)}
                      />
                      <img src={product.image} alt="" width={44} height={44} />
                      <span>{product.name}</span>
                      <strong>{formatCfa(product.priceCfa)}</strong>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}

      {status ? (
        <StatusModal ok={status.ok} title={status.title} onClose={() => setStatus(null)} />
      ) : null}
    </>
  );
}
