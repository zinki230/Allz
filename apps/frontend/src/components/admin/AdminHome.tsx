'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { optimizeImageFile } from '@/lib/image-file';
import {
  HOME_TEXT_FIELDS,
  defaultHomeContent,
  readHomeContent,
  resetHomeContent,
  saveHomeContent,
  type HomeContent,
  type HomeTexts,
} from '@/lib/home-content';
import type { LocalizedText } from '@/lib/catalog';

type Tab = 'hero' | 'collections' | 'categories' | 'brands' | 'promo' | 'texts';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'hero', label: 'Bannière' },
  { id: 'collections', label: 'Collections' },
  { id: 'categories', label: 'Catégories' },
  { id: 'brands', label: 'Marques' },
  { id: 'promo', label: 'Promo' },
  { id: 'texts', label: 'Textes' },
];

function AdminImageField({
  label,
  value,
  onChange,
  ratio = 'wide',
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  ratio?: 'wide' | 'square';
  hint?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const optimized = await optimizeImageFile(file, ratio === 'wide' ? 1600 : 900);
      onChange(optimized);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Impossible de charger cette image.');
    } finally {
      setBusy(false);
      input.value = '';
    }
  }

  return (
    <div className="admin-home-media">
      <div className={`admin-home-thumb${ratio === 'square' ? ' is-square' : ''}`}>
        {value ? (
          <img src={value} alt="" loading="lazy" decoding="async" />
        ) : (
          <span>Aucune image</span>
        )}
      </div>
      <div className="admin-home-media__fields">
        <span className="admin-home-label">{label}</span>
        <input
          className="admin-home-url"
          type="text"
          value={value}
          aria-label={`${label} — adresse de l'image`}
          placeholder="/images/hero-bg.png"
          onChange={(event) => {
            setError('');
            onChange(event.target.value);
          }}
        />
        <div className="admin-home-upload-row">
          <label className="admin-btn admin-btn--ghost admin-btn--sm admin-home-upload">
            {busy ? 'Traitement…' : 'Choisir une image'}
            <input type="file" accept="image/*" onChange={handleFile} disabled={busy} />
          </label>
          {hint ? <span className="admin-content__hint">{hint}</span> : null}
        </div>
        {error ? (
          <p className="auth__error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function moveItem<T>(list: T[], from: number, direction: -1 | 1): T[] {
  const to = from + direction;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item === undefined) return list;
  next.splice(to, 0, item);
  return next;
}

export default function AdminHome() {
  const [draft, setDraft] = useState<HomeContent>(() => defaultHomeContent());
  const [tab, setTab] = useState<Tab>('hero');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setDraft(readHomeContent());
  }, []);

  function touch() {
    setSaved(false);
    setError('');
  }

  function updateHero(index: number, patch: Partial<HomeContent['heroSlides'][number]>) {
    touch();
    setDraft((prev) => ({
      ...prev,
      heroSlides: prev.heroSlides.map((slide, i) => (i === index ? { ...slide, ...patch } : slide)),
    }));
  }

  function addHero() {
    touch();
    setDraft((prev) => ({
      ...prev,
      heroSlides: [
        ...prev.heroSlides,
        {
          image: '/images/hero-bg.png',
          title: { fr: 'Nouvelle bannière', en: 'New banner' },
          sub: { fr: 'Écrivez ici le texte de la bannière.', en: 'Write the banner text here.' },
          href: '/boutique',
        },
      ],
    }));
  }

  function removeHero(index: number) {
    if (draft.heroSlides.length <= 1) return;
    touch();
    setDraft((prev) => ({
      ...prev,
      heroSlides: prev.heroSlides.filter((_, i) => i !== index),
    }));
  }

  function moveHero(index: number, direction: -1 | 1) {
    touch();
    setDraft((prev) => ({
      ...prev,
      heroSlides: moveItem(prev.heroSlides, index, direction),
    }));
  }

  function updateCollection(index: number, patch: Partial<HomeContent['homeCollections'][number]>) {
    touch();
    setDraft((prev) => ({
      ...prev,
      homeCollections: prev.homeCollections.map((item, i) =>
        i === index ? { ...item, ...patch } : item,
      ),
    }));
  }

  function updateCategory(index: number, patch: Partial<HomeContent['categories'][number]>) {
    touch();
    setDraft((prev) => ({
      ...prev,
      categories: prev.categories.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  }

  function updateBrand(index: number, patch: Partial<HomeContent['brands'][number]>) {
    touch();
    setDraft((prev) => ({
      ...prev,
      brands: prev.brands.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  }

  function updatePromo(patch: Partial<HomeContent['promo']>) {
    touch();
    setDraft((prev) => ({ ...prev, promo: { ...prev.promo, ...patch } }));
  }

  function updateText(key: keyof HomeTexts, locale: keyof LocalizedText, value: string) {
    touch();
    setDraft((prev) => ({
      ...prev,
      texts: {
        ...prev.texts,
        [key]: { ...prev.texts[key], [locale]: value },
      },
    }));
  }

  function handleSave() {
    try {
      saveHomeContent(draft);
      setSaved(true);
      setError('');
    } catch {
      setSaved(false);
      setError(
        'Le stockage du navigateur est plein. Retirez une image ou choisissez une image plus légère.',
      );
    }
  }

  function handleReset() {
    resetHomeContent();
    setDraft(readHomeContent());
    setSaved(false);
    setError('');
  }

  return (
    <>
      <h1 className="admin__title">Page d&apos;accueil</h1>
      <p className="admin__sub">
        Modifiez les images et les textes affichés sur la première page du site public.
      </p>

      <div className="admin-tabs" role="tablist" aria-label="Contenus de la page d'accueil">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`admin-tab${tab === item.id ? ' is-active' : ''}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <section className="admin-card admin-content">
        {tab === 'hero' ? (
          <div className="admin-content__form">
            <p className="admin-content__hint">
              Images et textes du carrousel en haut de l&apos;accueil. Chaque bannière défile
              automatiquement. Formats conseillés : paysage 1600 × 900 px.
            </p>
            {draft.heroSlides.map((slide, index) => (
              <div className="admin-content__item" key={index}>
                <div className="admin-content__item-head">
                  <strong>Bannière {index + 1}</strong>
                  <div className="admin-home-item-tools">
                    <button
                      className="admin-btn admin-btn--ghost admin-btn--sm"
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveHero(index, -1)}
                    >
                      Monter
                    </button>
                    <button
                      className="admin-btn admin-btn--ghost admin-btn--sm"
                      type="button"
                      disabled={index === draft.heroSlides.length - 1}
                      onClick={() => moveHero(index, 1)}
                    >
                      Descendre
                    </button>
                    <button
                      className="admin-suspend"
                      type="button"
                      disabled={draft.heroSlides.length <= 1}
                      onClick={() => removeHero(index)}
                    >
                      Supprimer
                    </button>
                  </div>
                </div>

                <AdminImageField
                  label="Image de la bannière"
                  value={slide.image}
                  onChange={(image) => updateHero(index, { image })}
                  hint="Vous pouvez aussi coller une adresse d'image."
                />

                <div className="admin-content__pair">
                  <label className="admin-field">
                    <span>Titre (français)</span>
                    <input
                      type="text"
                      value={slide.title.fr}
                      onChange={(event) =>
                        updateHero(index, {
                          title: { ...slide.title, fr: event.target.value },
                        })
                      }
                    />
                  </label>
                  <label className="admin-field">
                    <span>Titre (anglais)</span>
                    <input
                      type="text"
                      value={slide.title.en}
                      onChange={(event) =>
                        updateHero(index, {
                          title: { ...slide.title, en: event.target.value },
                        })
                      }
                    />
                  </label>
                </div>

                <div className="admin-content__pair">
                  <label className="admin-field">
                    <span>Sous-titre (français)</span>
                    <textarea
                      rows={2}
                      value={slide.sub.fr}
                      onChange={(event) =>
                        updateHero(index, {
                          sub: { ...slide.sub, fr: event.target.value },
                        })
                      }
                    />
                  </label>
                  <label className="admin-field">
                    <span>Sous-titre (anglais)</span>
                    <textarea
                      rows={2}
                      value={slide.sub.en}
                      onChange={(event) =>
                        updateHero(index, {
                          sub: { ...slide.sub, en: event.target.value },
                        })
                      }
                    />
                  </label>
                </div>

                <label className="admin-field">
                  <span>Lien du bouton principal</span>
                  <input
                    type="text"
                    value={slide.href}
                    placeholder="/boutique"
                    onChange={(event) => updateHero(index, { href: event.target.value })}
                  />
                </label>
              </div>
            ))}
            <button className="admin-btn admin-btn--ghost" type="button" onClick={addHero}>
              Ajouter une bannière
            </button>
          </div>
        ) : null}

        {tab === 'collections' ? (
          <div className="admin-content__form">
            <p className="admin-content__hint">
              Photos rondes et libellés de la section « Collections » sur l&apos;accueil.
            </p>
            {draft.homeCollections.map((item, index) => (
              <div className="admin-content__item" key={index}>
                <div className="admin-content__item-head">
                  <strong>Collection {index + 1}</strong>
                  <div className="admin-home-item-tools">
                    <button
                      className="admin-btn admin-btn--ghost admin-btn--sm"
                      type="button"
                      disabled={index === 0}
                      onClick={() => {
                        touch();
                        setDraft((prev) => ({
                          ...prev,
                          homeCollections: moveItem(prev.homeCollections, index, -1),
                        }));
                      }}
                    >
                      Monter
                    </button>
                    <button
                      className="admin-btn admin-btn--ghost admin-btn--sm"
                      type="button"
                      disabled={index === draft.homeCollections.length - 1}
                      onClick={() => {
                        touch();
                        setDraft((prev) => ({
                          ...prev,
                          homeCollections: moveItem(prev.homeCollections, index, 1),
                        }));
                      }}
                    >
                      Descendre
                    </button>
                    <button
                      className="admin-suspend"
                      type="button"
                      onClick={() => {
                        touch();
                        setDraft((prev) => ({
                          ...prev,
                          homeCollections: prev.homeCollections.filter((_, i) => i !== index),
                        }));
                      }}
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
                <AdminImageField
                  label="Image de la collection"
                  value={item.src}
                  ratio="square"
                  onChange={(src) => updateCollection(index, { src })}
                />
                <label className="admin-field">
                  <span>Libellé</span>
                  <input
                    type="text"
                    value={item.label}
                    onChange={(event) => updateCollection(index, { label: event.target.value })}
                  />
                </label>
              </div>
            ))}
            <button
              className="admin-btn admin-btn--ghost"
              type="button"
              onClick={() => {
                touch();
                setDraft((prev) => ({
                  ...prev,
                  homeCollections: [
                    ...prev.homeCollections,
                    { src: '/images/collection-1.webp', label: 'Nouvelle collection' },
                  ],
                }));
              }}
            >
              Ajouter une collection
            </button>
          </div>
        ) : null}

        {tab === 'categories' ? (
          <div className="admin-content__form">
            <p className="admin-content__hint">
              Cartes de la section « Catégories » (rangée mobile et grands blocs sur ordinateur).
            </p>
            {draft.categories.map((item, index) => (
              <div className="admin-content__item" key={index}>
                <div className="admin-content__item-head">
                  <strong>Catégorie {index + 1}</strong>
                  <div className="admin-home-item-tools">
                    <button
                      className="admin-btn admin-btn--ghost admin-btn--sm"
                      type="button"
                      disabled={index === 0}
                      onClick={() => {
                        touch();
                        setDraft((prev) => ({
                          ...prev,
                          categories: moveItem(prev.categories, index, -1),
                        }));
                      }}
                    >
                      Monter
                    </button>
                    <button
                      className="admin-btn admin-btn--ghost admin-btn--sm"
                      type="button"
                      disabled={index === draft.categories.length - 1}
                      onClick={() => {
                        touch();
                        setDraft((prev) => ({
                          ...prev,
                          categories: moveItem(prev.categories, index, 1),
                        }));
                      }}
                    >
                      Descendre
                    </button>
                    <button
                      className="admin-suspend"
                      type="button"
                      onClick={() => {
                        touch();
                        setDraft((prev) => ({
                          ...prev,
                          categories: prev.categories.filter((_, i) => i !== index),
                        }));
                      }}
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
                <AdminImageField
                  label="Image de la catégorie"
                  value={item.src}
                  ratio="square"
                  onChange={(src) => updateCategory(index, { src })}
                />
                <label className="admin-field">
                  <span>Libellé</span>
                  <input
                    type="text"
                    value={item.label}
                    onChange={(event) => updateCategory(index, { label: event.target.value })}
                  />
                </label>
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={item.left}
                    onChange={(event) => updateCategory(index, { left: event.target.checked })}
                  />
                  <span>Aligner le texte à gauche</span>
                </label>
              </div>
            ))}
            <button
              className="admin-btn admin-btn--ghost"
              type="button"
              onClick={() => {
                touch();
                setDraft((prev) => ({
                  ...prev,
                  categories: [
                    ...prev.categories,
                    {
                      src: '/images/category-tennis.webp',
                      label: 'Nouvelle catégorie',
                      left: false,
                    },
                  ],
                }));
              }}
            >
              Ajouter une catégorie
            </button>
          </div>
        ) : null}

        {tab === 'brands' ? (
          <div className="admin-content__form">
            <p className="admin-content__hint">
              Logos de marques qui défilent sous la bannière d&apos;accueil. Laissez le texte
              alternatif vide pour une image décorative.
            </p>
            {draft.brands.map((brand, index) => (
              <div className="admin-content__item" key={index}>
                <div className="admin-content__item-head">
                  <strong>Marque {index + 1}</strong>
                  <div className="admin-home-item-tools">
                    <button
                      className="admin-btn admin-btn--ghost admin-btn--sm"
                      type="button"
                      disabled={index === 0}
                      onClick={() => {
                        touch();
                        setDraft((prev) => ({
                          ...prev,
                          brands: moveItem(prev.brands, index, -1),
                        }));
                      }}
                    >
                      Monter
                    </button>
                    <button
                      className="admin-btn admin-btn--ghost admin-btn--sm"
                      type="button"
                      disabled={index === draft.brands.length - 1}
                      onClick={() => {
                        touch();
                        setDraft((prev) => ({
                          ...prev,
                          brands: moveItem(prev.brands, index, 1),
                        }));
                      }}
                    >
                      Descendre
                    </button>
                    <button
                      className="admin-suspend"
                      type="button"
                      onClick={() => {
                        touch();
                        setDraft((prev) => ({
                          ...prev,
                          brands: prev.brands.filter((_, i) => i !== index),
                        }));
                      }}
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
                <AdminImageField
                  label="Logo de la marque"
                  value={brand.src}
                  ratio="square"
                  onChange={(src) => updateBrand(index, { src })}
                />
                <label className="admin-field">
                  <span>Texte alternatif</span>
                  <input
                    type="text"
                    value={brand.alt}
                    onChange={(event) => updateBrand(index, { alt: event.target.value })}
                  />
                </label>
              </div>
            ))}
            <button
              className="admin-btn admin-btn--ghost"
              type="button"
              onClick={() => {
                touch();
                setDraft((prev) => ({
                  ...prev,
                  brands: [
                    ...prev.brands,
                    { src: '/images/brand-1.webp', size: 100, alt: 'Marque partenaire' },
                  ],
                }));
              }}
            >
              Ajouter une marque
            </button>
          </div>
        ) : null}

        {tab === 'promo' ? (
          <div className="admin-content__form">
            <p className="admin-content__hint">
              Bannière promotionnelle : version ordinateur et version mobile (titre, texte et
              image).
            </p>
            <AdminImageField
              label="Image de la promo (ordinateur)"
              value={draft.promo.image}
              onChange={(image) => updatePromo({ image })}
            />
            <AdminImageField
              label="Image de la promo (mobile)"
              value={draft.promo.mobileImage}
              onChange={(mobileImage) => updatePromo({ mobileImage })}
            />

            <div className="admin-content__pair">
              <label className="admin-field">
                <span>Titre de la promo (français)</span>
                <textarea
                  rows={2}
                  value={draft.promo.title.fr}
                  onChange={(event) =>
                    updatePromo({ title: { ...draft.promo.title, fr: event.target.value } })
                  }
                />
              </label>
              <label className="admin-field">
                <span>Titre de la promo (anglais)</span>
                <textarea
                  rows={2}
                  value={draft.promo.title.en}
                  onChange={(event) =>
                    updatePromo({ title: { ...draft.promo.title, en: event.target.value } })
                  }
                />
              </label>
            </div>

            <div className="admin-content__pair">
              <label className="admin-field">
                <span>Sous-titre de la promo (français)</span>
                <input
                  type="text"
                  value={draft.promo.sub.fr}
                  onChange={(event) =>
                    updatePromo({ sub: { ...draft.promo.sub, fr: event.target.value } })
                  }
                />
              </label>
              <label className="admin-field">
                <span>Sous-titre de la promo (anglais)</span>
                <input
                  type="text"
                  value={draft.promo.sub.en}
                  onChange={(event) =>
                    updatePromo({ sub: { ...draft.promo.sub, en: event.target.value } })
                  }
                />
              </label>
            </div>

            <div className="admin-content__pair">
              <label className="admin-field">
                <span>Titre mobile (français)</span>
                <textarea
                  rows={2}
                  value={draft.promo.mobileTitle.fr}
                  onChange={(event) =>
                    updatePromo({
                      mobileTitle: { ...draft.promo.mobileTitle, fr: event.target.value },
                    })
                  }
                />
              </label>
              <label className="admin-field">
                <span>Titre mobile (anglais)</span>
                <textarea
                  rows={2}
                  value={draft.promo.mobileTitle.en}
                  onChange={(event) =>
                    updatePromo({
                      mobileTitle: { ...draft.promo.mobileTitle, en: event.target.value },
                    })
                  }
                />
              </label>
            </div>

            <div className="admin-content__pair">
              <label className="admin-field">
                <span>Texte mobile (français)</span>
                <input
                  type="text"
                  value={draft.promo.mobileSub.fr}
                  onChange={(event) =>
                    updatePromo({
                      mobileSub: { ...draft.promo.mobileSub, fr: event.target.value },
                    })
                  }
                />
              </label>
              <label className="admin-field">
                <span>Texte mobile (anglais)</span>
                <input
                  type="text"
                  value={draft.promo.mobileSub.en}
                  onChange={(event) =>
                    updatePromo({
                      mobileSub: { ...draft.promo.mobileSub, en: event.target.value },
                    })
                  }
                />
              </label>
            </div>

            <label className="admin-field">
              <span>Lien de la promo</span>
              <input
                type="text"
                value={draft.promo.href}
                placeholder="/boutique"
                onChange={(event) => updatePromo({ href: event.target.value })}
              />
            </label>
          </div>
        ) : null}

        {tab === 'texts' ? (
          <div className="admin-content__form">
            <p className="admin-content__hint">
              Titres de sections et libellés des boutons affichés sur l&apos;accueil (français et
              anglais).
            </p>
            {HOME_TEXT_FIELDS.map((field) => (
              <div className="admin-content__item" key={field.key}>
                <strong>{field.label}</strong>
                <div className="admin-content__pair">
                  <label className="admin-field">
                    <span>Français</span>
                    <input
                      type="text"
                      value={draft.texts[field.key].fr}
                      onChange={(event) => updateText(field.key, 'fr', event.target.value)}
                    />
                  </label>
                  <label className="admin-field">
                    <span>Anglais</span>
                    <input
                      type="text"
                      value={draft.texts[field.key].en}
                      onChange={(event) => updateText(field.key, 'en', event.target.value)}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        <div className="admin-content__actions">
          <button className="admin-btn admin-btn--solid" type="button" onClick={handleSave}>
            Enregistrer
          </button>
          <button className="admin-btn admin-btn--ghost" type="button" onClick={handleReset}>
            Réinitialiser l&apos;accueil
          </button>
          <Link
            className="admin-btn admin-btn--ghost"
            href="/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Voir la page d&apos;accueil
          </Link>
          {saved ? (
            <span className="admin-settings__saved">Page d&apos;accueil enregistrée.</span>
          ) : null}
        </div>
        {error ? (
          <p className="auth__error" role="alert">
            {error}
          </p>
        ) : null}
      </section>
    </>
  );
}
