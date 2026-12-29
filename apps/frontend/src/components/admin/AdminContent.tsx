'use client';

import { useEffect, useState } from 'react';
import { getAccessToken } from '@/lib/session';
import type { InfoPageContent, InfoSlug } from '@/lib/content';
import {
  INFO_LABELS,
  INFO_SLUGS,
  readSiteContent,
  resetSiteContent,
  saveSiteContent,
  type SiteContent,
} from '@/lib/site-content';

type Tab = 'contact' | 'socials' | InfoSlug;
const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

export default function AdminContent() {
  const [draft, setDraft] = useState<SiteContent>(() => readSiteContent());
  const [tab, setTab] = useState<Tab>('contact');
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  // Au montage, on recharge la version enregistrée dans le navigateur.
  useEffect(() => {
    setDraft(readSiteContent());
    if (!API) return;
    let cancelled = false;
    void fetch(`${API}/content/about`, { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) return null;
        return (await response.json()) as InfoPageContent | null;
      })
      .then((about) => {
        if (!cancelled && about) {
          setDraft((current) => ({ ...current, pages: { ...current.pages, about } }));
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  function touch() {
    setSaved(false);
    setSaveError('');
  }

  function updatePage(slug: InfoSlug, updater: (page: InfoPageContent) => InfoPageContent) {
    touch();
    setDraft((prev) => ({
      ...prev,
      pages: { ...prev.pages, [slug]: updater(prev.pages[slug]) },
    }));
  }

  async function handleSave() {
    setSaving(true);
    setSaveError('');
    try {
      if (tab === 'about') {
        const token = getAccessToken();
        if (!API || !token) throw new Error('Reconnectez-vous avec un compte administrateur.');
        const response = await fetch(`${API}/admin/content/about`, {
          method: 'PUT',
          headers: {
            authorization: `Bearer ${token}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify(draft.pages.about),
        });
        if (!response.ok) throw new Error('Enregistrement de la page À propos impossible.');
      } else {
        saveSiteContent(draft);
      }
      setSaved(true);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Enregistrement impossible.');
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    if (tab === 'about') {
      setDraft((current) => ({
        ...current,
        pages: { ...current.pages, about: readSiteContent().pages.about },
      }));
    } else {
      resetSiteContent();
      setDraft(readSiteContent());
    }
    setSaved(false);
    setSaveError('');
  }

  const page = tab === 'contact' || tab === 'socials' ? null : draft.pages[tab];

  return (
    <>
      <h1 className="admin__title">Service client</h1>
      <p className="admin__sub">Coordonnées et pages d&apos;information affichées sur le site</p>

      <div className="admin-tabs" role="tablist" aria-label="Contenus du service client">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'contact'}
          className={`admin-tab${tab === 'contact' ? ' is-active' : ''}`}
          onClick={() => setTab('contact')}
        >
          Coordonnées
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'socials'}
          className={`admin-tab${tab === 'socials' ? ' is-active' : ''}`}
          onClick={() => setTab('socials')}
        >
          Réseaux sociaux
        </button>
        {INFO_SLUGS.map((slug) => (
          <button
            key={slug}
            type="button"
            role="tab"
            aria-selected={tab === slug}
            className={`admin-tab${tab === slug ? ' is-active' : ''}`}
            onClick={() => setTab(slug)}
          >
            {INFO_LABELS[slug]}
          </button>
        ))}
      </div>

      <section className="admin-card admin-content">
        {tab === 'contact' ? (
          <div className="admin-content__form">
            <label className="admin-field">
              <span>Horaires (français)</span>
              <input
                type="text"
                value={draft.support.hours.fr}
                onChange={(event) => {
                  touch();
                  setDraft({
                    ...draft,
                    support: {
                      ...draft.support,
                      hours: { ...draft.support.hours, fr: event.target.value },
                    },
                  });
                }}
              />
            </label>
            <label className="admin-field">
              <span>Horaires (anglais)</span>
              <input
                type="text"
                value={draft.support.hours.en}
                onChange={(event) => {
                  touch();
                  setDraft({
                    ...draft,
                    support: {
                      ...draft.support,
                      hours: { ...draft.support.hours, en: event.target.value },
                    },
                  });
                }}
              />
            </label>
            <label className="admin-field">
              <span>Canaux / WhatsApp (français)</span>
              <input
                type="text"
                value={draft.support.channels.fr}
                onChange={(event) => {
                  touch();
                  setDraft({
                    ...draft,
                    support: {
                      ...draft.support,
                      channels: { ...draft.support.channels, fr: event.target.value },
                    },
                  });
                }}
              />
            </label>
            <label className="admin-field">
              <span>Canaux / WhatsApp (anglais)</span>
              <input
                type="text"
                value={draft.support.channels.en}
                onChange={(event) => {
                  touch();
                  setDraft({
                    ...draft,
                    support: {
                      ...draft.support,
                      channels: { ...draft.support.channels, en: event.target.value },
                    },
                  });
                }}
              />
            </label>
            <label className="admin-field">
              <span>E-mail de contact</span>
              <input
                type="email"
                value={draft.support.email}
                onChange={(event) => {
                  touch();
                  setDraft({ ...draft, support: { ...draft.support, email: event.target.value } });
                }}
              />
            </label>
            <label className="admin-field">
              <span>Téléphone</span>
              <input
                type="text"
                value={draft.support.phone}
                onChange={(event) => {
                  touch();
                  setDraft({ ...draft, support: { ...draft.support, phone: event.target.value } });
                }}
              />
            </label>
          </div>
        ) : tab === 'socials' ? (
          <div className="admin-content__form">
            <p className="admin-content__hint">
              Liens affichés dans l&apos;en-tête de la page d&apos;accueil. Laissez un champ vide
              pour masquer l&apos;icône.
            </p>
            {draft.socials.map((social, index) => (
              <label className="admin-field" key={social.label}>
                <span>{social.label}</span>
                <input
                  type="url"
                  value={social.url}
                  placeholder={`https://www.${social.label.toLowerCase()}.com/allz`}
                  onChange={(event) => {
                    touch();
                    setDraft({
                      ...draft,
                      socials: draft.socials.map((item, i) =>
                        i === index ? { ...item, url: event.target.value } : item,
                      ),
                    });
                  }}
                />
              </label>
            ))}
          </div>
        ) : page ? (
          <div className="admin-content__form">
            <div className="admin-content__pair">
              <label className="admin-field">
                <span>Titre (français)</span>
                <input
                  type="text"
                  value={page.title.fr}
                  onChange={(event) =>
                    updatePage(tab, (p) => ({
                      ...p,
                      title: { ...p.title, fr: event.target.value },
                    }))
                  }
                />
              </label>
              <label className="admin-field">
                <span>Titre (anglais)</span>
                <input
                  type="text"
                  value={page.title.en}
                  onChange={(event) =>
                    updatePage(tab, (p) => ({
                      ...p,
                      title: { ...p.title, en: event.target.value },
                    }))
                  }
                />
              </label>
            </div>

            <div className="admin-content__pair">
              <label className="admin-field">
                <span>Introduction (français)</span>
                <textarea
                  rows={2}
                  value={page.intro.fr}
                  onChange={(event) =>
                    updatePage(tab, (p) => ({
                      ...p,
                      intro: { ...p.intro, fr: event.target.value },
                    }))
                  }
                />
              </label>
              <label className="admin-field">
                <span>Introduction (anglais)</span>
                <textarea
                  rows={2}
                  value={page.intro.en}
                  onChange={(event) =>
                    updatePage(tab, (p) => ({
                      ...p,
                      intro: { ...p.intro, en: event.target.value },
                    }))
                  }
                />
              </label>
            </div>

            {page.faq ? (
              <div className="admin-content__block">
                <h2>Questions fréquentes</h2>
                {page.faq.map((item, index) => (
                  <div className="admin-content__item" key={index}>
                    <div className="admin-content__item-head">
                      <strong>Question {index + 1}</strong>
                      <button
                        className="admin-suspend"
                        type="button"
                        onClick={() =>
                          updatePage(tab, (p) => ({
                            ...p,
                            faq: (p.faq ?? []).filter((_, i) => i !== index),
                          }))
                        }
                      >
                        Supprimer
                      </button>
                    </div>
                    <div className="admin-content__pair">
                      <label className="admin-field">
                        <span>Question (français)</span>
                        <input
                          type="text"
                          value={item.question.fr}
                          onChange={(event) =>
                            updatePage(tab, (p) => ({
                              ...p,
                              faq: (p.faq ?? []).map((f, i) =>
                                i === index
                                  ? { ...f, question: { ...f.question, fr: event.target.value } }
                                  : f,
                              ),
                            }))
                          }
                        />
                      </label>
                      <label className="admin-field">
                        <span>Question (anglais)</span>
                        <input
                          type="text"
                          value={item.question.en}
                          onChange={(event) =>
                            updatePage(tab, (p) => ({
                              ...p,
                              faq: (p.faq ?? []).map((f, i) =>
                                i === index
                                  ? { ...f, question: { ...f.question, en: event.target.value } }
                                  : f,
                              ),
                            }))
                          }
                        />
                      </label>
                    </div>
                    <div className="admin-content__pair">
                      <label className="admin-field">
                        <span>Réponse (français)</span>
                        <textarea
                          rows={2}
                          value={item.answer.fr}
                          onChange={(event) =>
                            updatePage(tab, (p) => ({
                              ...p,
                              faq: (p.faq ?? []).map((f, i) =>
                                i === index
                                  ? { ...f, answer: { ...f.answer, fr: event.target.value } }
                                  : f,
                              ),
                            }))
                          }
                        />
                      </label>
                      <label className="admin-field">
                        <span>Réponse (anglais)</span>
                        <textarea
                          rows={2}
                          value={item.answer.en}
                          onChange={(event) =>
                            updatePage(tab, (p) => ({
                              ...p,
                              faq: (p.faq ?? []).map((f, i) =>
                                i === index
                                  ? { ...f, answer: { ...f.answer, en: event.target.value } }
                                  : f,
                              ),
                            }))
                          }
                        />
                      </label>
                    </div>
                  </div>
                ))}
                <button
                  className="admin-btn admin-btn--ghost"
                  type="button"
                  onClick={() =>
                    updatePage(tab, (p) => ({
                      ...p,
                      faq: [
                        ...(p.faq ?? []),
                        {
                          question: { fr: 'Nouvelle question', en: 'New question' },
                          answer: { fr: '', en: '' },
                        },
                      ],
                    }))
                  }
                >
                  Ajouter une question
                </button>
              </div>
            ) : null}

            <div className="admin-content__block">
              <h2>Sections</h2>
              {page.sections.map((section, index) => (
                <div className="admin-content__item" key={index}>
                  <div className="admin-content__item-head">
                    <strong>Section {index + 1}</strong>
                    <button
                      className="admin-suspend"
                      type="button"
                      onClick={() =>
                        updatePage(tab, (p) => ({
                          ...p,
                          sections: p.sections.filter((_, i) => i !== index),
                        }))
                      }
                    >
                      Supprimer
                    </button>
                  </div>
                  <div className="admin-content__pair">
                    <label className="admin-field">
                      <span>Titre (français)</span>
                      <input
                        type="text"
                        value={section.title.fr}
                        onChange={(event) =>
                          updatePage(tab, (p) => ({
                            ...p,
                            sections: p.sections.map((s, i) =>
                              i === index
                                ? { ...s, title: { ...s.title, fr: event.target.value } }
                                : s,
                            ),
                          }))
                        }
                      />
                    </label>
                    <label className="admin-field">
                      <span>Titre (anglais)</span>
                      <input
                        type="text"
                        value={section.title.en}
                        onChange={(event) =>
                          updatePage(tab, (p) => ({
                            ...p,
                            sections: p.sections.map((s, i) =>
                              i === index
                                ? { ...s, title: { ...s.title, en: event.target.value } }
                                : s,
                            ),
                          }))
                        }
                      />
                    </label>
                  </div>
                  <div className="admin-content__pair">
                    <label className="admin-field">
                      <span>Texte (français) — un paragraphe par ligne</span>
                      <textarea
                        rows={3}
                        value={section.paragraphs.map((paragraph) => paragraph.fr).join('\n')}
                        onChange={(event) => {
                          const lines = event.target.value
                            .split('\n')
                            .filter((line) => line.trim() !== '');
                          updatePage(tab, (p) => ({
                            ...p,
                            sections: p.sections.map((s, i) =>
                              i === index
                                ? {
                                    ...s,
                                    paragraphs: lines.map((line, j) => ({
                                      fr: line,
                                      en: s.paragraphs[j]?.en ?? '',
                                    })),
                                  }
                                : s,
                            ),
                          }));
                        }}
                      />
                    </label>
                    <label className="admin-field">
                      <span>Texte (anglais) — un paragraphe par ligne</span>
                      <textarea
                        rows={3}
                        value={section.paragraphs.map((paragraph) => paragraph.en).join('\n')}
                        onChange={(event) => {
                          const lines = event.target.value
                            .split('\n')
                            .filter((line) => line.trim() !== '');
                          updatePage(tab, (p) => ({
                            ...p,
                            sections: p.sections.map((s, i) =>
                              i === index
                                ? {
                                    ...s,
                                    paragraphs: lines.map((line, j) => ({
                                      fr: s.paragraphs[j]?.fr ?? '',
                                      en: line,
                                    })),
                                  }
                                : s,
                            ),
                          }));
                        }}
                      />
                    </label>
                  </div>
                </div>
              ))}
              <button
                className="admin-btn admin-btn--ghost"
                type="button"
                onClick={() =>
                  updatePage(tab, (p) => ({
                    ...p,
                    sections: [
                      ...p.sections,
                      {
                        title: { fr: 'Nouvelle section', en: 'New section' },
                        paragraphs: [{ fr: '', en: '' }],
                      },
                    ],
                  }))
                }
              >
                Ajouter une section
              </button>
            </div>
          </div>
        ) : null}

        <div className="admin-content__actions">
          <button
            className="admin-btn admin-btn--solid"
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
          >
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
          <button className="admin-btn admin-btn--ghost" type="button" onClick={handleReset}>
            Réinitialiser les contenus
          </button>
          {saved ? <span className="admin-settings__saved">Contenus enregistrés.</span> : null}
          {saveError ? (
            <span className="admin-settings__error" role="alert">
              {saveError}
            </span>
          ) : null}
        </div>
      </section>
    </>
  );
}
