'use client';

import { useEffect, useState } from 'react';
import { ADMIN_TIERS } from '@/lib/admin-store';
import { fetchManagedBrands, saveManagedBrands } from '@/lib/brands';
import { fetchManagedCollections, saveManagedCollections } from '@/lib/collections';
import { getAccessToken } from '@/lib/session';
import {
  defaultFilterSettings,
  readFilterSettings,
  resetFilterSettings,
  saveFilterSettings,
  type FilterSettings,
} from '@/lib/filter-settings';

function TagEditor({
  title,
  hint,
  values,
  onChange,
}: {
  title: string;
  hint?: string;
  values: string[];
  onChange: (next: string[]) => void;
}) {
  const [input, setInput] = useState('');

  function add() {
    const value = input.trim();
    if (!value || values.includes(value)) return;
    onChange([...values, value]);
    setInput('');
  }

  return (
    <div className="admin-filter-block">
      <h2>{title}</h2>
      {hint ? <p className="admin-content__hint">{hint}</p> : null}
      <div className="admin-tags">
        {values.length === 0 ? <span className="admin-filter-empty">Aucune valeur</span> : null}
        {values.map((value) => (
          <span className="admin-tag" key={value}>
            {value}
            <button
              type="button"
              aria-label={`Retirer ${value}`}
              onClick={() => onChange(values.filter((item) => item !== value))}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="admin-add-row">
        <input
          className="admin-add-input"
          type="text"
          value={input}
          placeholder="Ajouter une valeur"
          aria-label={`Ajouter dans ${title}`}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              add();
            }
          }}
        />
        <button className="admin-btn admin-btn--ghost admin-btn--sm" type="button" onClick={add}>
          Ajouter
        </button>
      </div>
    </div>
  );
}

export default function AdminFilters() {
  const [draft, setDraft] = useState<FilterSettings>(() => defaultFilterSettings());
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [brands, setBrands] = useState<string[]>([]);
  const [brandsSaved, setBrandsSaved] = useState(false);
  const [brandsError, setBrandsError] = useState('');
  const [collections, setCollections] = useState<string[]>([]);
  const [collectionsSaved, setCollectionsSaved] = useState(false);
  const [collectionsError, setCollectionsError] = useState('');

  useEffect(() => {
    void fetchManagedBrands().then(setBrands);
    void fetchManagedCollections().then(setCollections);
  }, []);

  async function handleSaveCollections() {
    const token = getAccessToken();
    if (!token) {
      setCollectionsError('Reconnectez-vous pour enregistrer les collections.');
      return;
    }
    setCollectionsError('');
    try {
      const next = await saveManagedCollections(collections, token);
      setCollections(next);
      setCollectionsSaved(true);
    } catch (cause) {
      setCollectionsError(cause instanceof Error ? cause.message : 'Erreur API');
    }
  }

  async function handleSaveBrands() {
    const token = getAccessToken();
    if (!token) {
      setBrandsError('Reconnectez-vous pour enregistrer les marques.');
      return;
    }
    setBrandsError('');
    try {
      const next = await saveManagedBrands(brands, token);
      setBrands(next);
      setBrandsSaved(true);
    } catch (cause) {
      setBrandsError(cause instanceof Error ? cause.message : 'Erreur API');
    }
  }

  useEffect(() => {
    setDraft(readFilterSettings());
  }, []);

  function update(patch: Partial<FilterSettings>) {
    setSaved(false);
    setError('');
    setDraft((prev) => ({ ...prev, ...patch }));
  }

  function handleSave() {
    if (draft.sizeMin >= draft.sizeMax) {
      setError('La pointure minimum doit être plus petite que la pointure maximum.');
      return;
    }
    if (draft.sizeStep < 1) {
      setError('Le pas des pointures doit être au moins 1.');
      return;
    }
    saveFilterSettings(draft);
    setSaved(true);
  }

  function handleReset() {
    resetFilterSettings();
    setDraft(readFilterSettings());
    setError('');
    setSaved(false);
  }

  return (
    <>
      <h1 className="admin__title">Filtres de la boutique</h1>
      <p className="admin__sub">
        Collections, catégories, types, gammes, couleurs et pointures affichés dans /boutique
      </p>

      <section className="admin-card admin-content">
        <div className="admin-content__form">
          <TagEditor
            title="Collections"
            hint="Collections affichées dans la boutique (Tennis, Babouches, Pulls, Talons, Chemises…). Les articles sont associés via leurs catégories."
            values={collections}
            onChange={(next) => {
              setCollections(next);
              setCollectionsSaved(false);
            }}
          />

          <TagEditor
            title="Catégories"
            hint="Catégories d'acheteur affichées dans les filtres (Homme, Femme, Enfant…)."
            values={draft.productCategories}
            onChange={(next) => update({ productCategories: next })}
          />

          <TagEditor
            title="Types"
            hint="Types d'articles proposés (Basket, Mocassins, Sneakers…)."
            values={draft.types}
            onChange={(next) => update({ types: next })}
          />

          <div className="admin-filter-block">
            <h2>Gammes</h2>
            <p className="admin-content__hint">Gammes proposées dans le filtre Gamme.</p>
            <div className="admin-tags">
              {ADMIN_TIERS.map((tier) => {
                const active = draft.tiers.includes(tier.value);
                return (
                  <button
                    key={tier.value}
                    type="button"
                    className={`admin-chip${active ? ' is-active' : ''}`}
                    aria-pressed={active}
                    onClick={() =>
                      update({
                        tiers: active
                          ? draft.tiers.filter((item) => item !== tier.value)
                          : [...draft.tiers, tier.value],
                      })
                    }
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>
          </div>

          <TagEditor
            title="Couleurs"
            hint="Couleurs proposées dans le filtre Couleur (Noir, Blanc, Rouge…)."
            values={draft.colors}
            onChange={(next) => update({ colors: next })}
          />

          <div className="admin-filter-block">
            <h2>Pointures</h2>
            <p className="admin-content__hint">
              Bornes et pas de la liste des pointures (ex. 35 à 46, pas 1).
            </p>
            <div className="admin-filter-sizes">
              <label className="admin-field">
                <span>Pointure minimum</span>
                <input
                  type="number"
                  min={16}
                  max={60}
                  value={draft.sizeMin}
                  onChange={(event) => update({ sizeMin: Number(event.target.value) })}
                />
              </label>
              <label className="admin-field">
                <span>Pointure maximum</span>
                <input
                  type="number"
                  min={16}
                  max={60}
                  value={draft.sizeMax}
                  onChange={(event) => update({ sizeMax: Number(event.target.value) })}
                />
              </label>
              <label className="admin-field">
                <span>Pas</span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={draft.sizeStep}
                  onChange={(event) => update({ sizeStep: Number(event.target.value) })}
                />
              </label>
            </div>
          </div>
        </div>

        {error ? (
          <p className="auth__error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="admin-content__actions">
          <button className="admin-btn admin-btn--solid" type="button" onClick={handleSave}>
            Enregistrer
          </button>
          <button className="admin-btn admin-btn--ghost" type="button" onClick={handleReset}>
            Réinitialiser les filtres
          </button>
          {saved ? <span className="admin-settings__saved">Filtres enregistrés.</span> : null}
        </div>
      </section>

      <section className="admin-card admin-content">
        <div className="admin-content__actions">
          <button
            className="admin-btn admin-btn--solid"
            type="button"
            onClick={() => void handleSaveCollections()}
          >
            Enregistrer les collections
          </button>
          {collectionsSaved ? (
            <span className="admin-settings__saved">Collections enregistrées.</span>
          ) : null}
          {collectionsError ? (
            <p className="auth__error" role="alert">
              {collectionsError}
            </p>
          ) : null}
        </div>
      </section>

      <section className="admin-card admin-content">
        <div className="admin-content__form">
          <TagEditor
            title="Marques"
            hint="Marques proposées dans le formulaire produit et dans le filtre Marque de la boutique."
            values={brands}
            onChange={(next) => {
              setBrands(next);
              setBrandsSaved(false);
            }}
          />
        </div>

        {brandsError ? (
          <p className="auth__error" role="alert">
            {brandsError}
          </p>
        ) : null}

        <div className="admin-content__actions">
          <button
            className="admin-btn admin-btn--solid"
            type="button"
            onClick={() => void handleSaveBrands()}
          >
            Enregistrer les marques
          </button>
          {brandsSaved ? (
            <span className="admin-settings__saved">Marques enregistrées.</span>
          ) : null}
        </div>
      </section>
    </>
  );
}
