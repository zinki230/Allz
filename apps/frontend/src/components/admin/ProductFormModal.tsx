'use client';

import { useState } from 'react';
import { useFilterSettings } from '@/lib/filter-settings';
import {
  ADMIN_CATEGORIES,
  ADMIN_SIZES,
  ADMIN_TIERS,
  addAdminProduct,
  type AdminProduct,
} from '@/lib/admin-store';

export default function ProductFormModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (ok: boolean) => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const filterSettings = useFilterSettings();
  const [category, setCategory] = useState<AdminProduct['category']>('Homme');
  const [collection, setCollection] = useState<string>(
    filterSettings.filterCollections[0] ?? 'Chaussures',
  );
  const [types, setTypes] = useState<string[]>([]);
  const [tier, setTier] = useState<NonNullable<AdminProduct['tier']>>('entree');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [sizes, setSizes] = useState<number[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [video, setVideo] = useState('');

  function toggleSize(size: number) {
    setSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size].sort((a, b) => a - b),
    );
  }

  function handlePhotos(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;
    const valid = files.filter((file) => file.size <= 1_500_000);
    if (!valid.length) {
      setImages([]);
      return;
    }
    Promise.all(
      valid.map(
        (file) =>
          new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result ?? ''));
            reader.readAsDataURL(file);
          }),
      ),
    ).then((results) => setImages((prev) => [...prev, ...results]));
  }

  function handleVideo(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 8_000_000) {
      setVideo('');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setVideo(String(reader.result ?? ''));
    reader.readAsDataURL(file);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const priceCfa = Number(price);
    const qty = Number(quantity);

    if (
      name.trim().length < 2 ||
      !Number.isFinite(priceCfa) ||
      priceCfa <= 0 ||
      !Number.isFinite(qty) ||
      qty < 0 ||
      sizes.length === 0 ||
      images.length === 0
    ) {
      onSaved(false);
      return;
    }

    addAdminProduct({
      name: name.trim(),
      description: description.trim(),
      category,
      collection,
      types,
      priceCfa: Math.round(priceCfa),
      quantity: Math.round(qty),
      sizes,
      image: images[0] as string,
      ...(images.length > 1 ? { gallery: images } : {}),
      ...(video ? { video } : {}),
      tier,
    });
    onSaved(true);
  }

  return (
    <div
      className="admin-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <form className="admin-sheet" onSubmit={handleSubmit} noValidate>
        <header className="admin-sheet__head">
          <button
            className="admin-sheet__back"
            type="button"
            onClick={onClose}
            aria-label="Fermer le formulaire"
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
          <h2 className="admin-sheet__title" id="product-modal-title">
            Ajouter un article
          </h2>
          <div className="admin-sheet__actions">
            <button className="admin-btn admin-btn--ghost" type="button" onClick={onClose}>
              Annuler
            </button>
            <button className="admin-btn admin-btn--solid" type="submit">
              Enregistrer
            </button>
          </div>
        </header>

        <div className="admin-sheet__grid">
          <section className="admin-panel admin-panel--tall">
            <h3 className="admin-panel__title">Informations</h3>
            <label className="admin-field">
              <span>Nom de l'article</span>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Basket running Air"
              />
            </label>
            <label className="admin-field">
              <span>Description</span>
              <textarea
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Matière, confort, usage..."
              />
            </label>
          </section>

          <div className="admin-sheet__col">
            <section className="admin-panel">
              <h3 className="admin-panel__title">Catégorie</h3>
              <div className="admin-chips">
                {ADMIN_CATEGORIES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`admin-chip${category === item ? ' is-active' : ''}`}
                    aria-pressed={category === item}
                    onClick={() => setCategory(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <label className="admin-field">
                <span>Collection</span>
                <select
                  className="admin-select"
                  value={collection}
                  onChange={(event) => setCollection(event.target.value)}
                >
                  {filterSettings.filterCollections.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <div className="admin-chips">
                {filterSettings.types.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`admin-chip${types.includes(item) ? ' is-active' : ''}`}
                    aria-pressed={types.includes(item)}
                    onClick={() =>
                      setTypes((prev) =>
                        prev.includes(item)
                          ? prev.filter((value) => value !== item)
                          : [...prev, item],
                      )
                    }
                  >
                    {item}
                  </button>
                ))}
              </div>
              <label className="admin-field">
                <span>Gamme du produit</span>
                <select
                  className="admin-select"
                  value={tier}
                  onChange={(event) =>
                    setTier(event.target.value as NonNullable<AdminProduct['tier']>)
                  }
                >
                  {ADMIN_TIERS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            </section>

            <section className="admin-panel">
              <label className="admin-field">
                <span>Prix (FCFA)</span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  placeholder="25 000"
                />
              </label>
              <label className="admin-field">
                <span>Quantité</span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  placeholder="30"
                />
              </label>
            </section>
          </div>

          <section className="admin-panel">
            <h3 className="admin-panel__title">Photos</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {images.map((src, index) => (
                <img
                  key={index}
                  src={src}
                  alt={`Aperçu ${index + 1}`}
                  style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 12 }}
                />
              ))}
            </div>
            <label className="admin-photo">
              <>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 16V4M7 9l5-5 5 5" />
                  <path d="M4 16v3h16v-3" />
                </svg>
                <span>Ajouter des photos</span>
              </>
              <input type="file" accept="image/*" multiple onChange={handlePhotos} hidden />
            </label>
          </section>

          <section className="admin-panel">
            <h3 className="admin-panel__title">Vidéo</h3>
            <label className="admin-photo">
              {video ? (
                <video src={video} controls style={{ width: '100%' }} />
              ) : (
                <>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 16V4M7 9l5-5 5 5" />
                    <path d="M4 16v3h16v-3" />
                  </svg>
                  <span>Ajouter une vidéo</span>
                </>
              )}
              <input type="file" accept="video/*" onChange={handleVideo} hidden />
            </label>
          </section>

          <section className="admin-panel">
            <h3 className="admin-panel__title">Pointures disponibles</h3>
            <div className="admin-sizes">
              {ADMIN_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  className={`admin-size${sizes.includes(size) ? ' is-active' : ''}`}
                  aria-pressed={sizes.includes(size)}
                  onClick={() => toggleSize(size)}
                >
                  {size}
                </button>
              ))}
            </div>
          </section>
        </div>
      </form>
    </div>
  );
}
