'use client';

import { useEffect, useState } from 'react';
import { ADMIN_TIERS } from '@/lib/admin-store';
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
            hint="Valeurs du filtre Collection (ex. Chaussures)."
            values={draft.filterCollections}
            onChange={(next) => update({ filterCollections: next })}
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
    </>
  );
}
