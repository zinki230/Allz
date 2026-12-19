'use client';

import { useState } from 'react';
import { resetAdminState, saveAdminSettings, useAdminState } from '@/lib/admin-store';

export default function AdminSettings() {
  const { settings } = useAdminState();
  const [draft, setDraft] = useState({ ...settings, yearlyRecap: settings.yearlyRecap ?? true });
  const [saved, setSaved] = useState(false);
  const [recapSent, setRecapSent] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    saveAdminSettings(draft);
    setSaved(true);
  }

  return (
    <>
      <h1 className="admin__title">Paramètres</h1>
      <p className="admin__sub">Réglages de la boutique et du backoffice</p>

      <section className="admin-card admin-settings">
        <form onSubmit={handleSubmit} className="admin-settings__form">
          <label className="admin-field">
            <span>Nom de la boutique</span>
            <input
              type="text"
              value={draft.storeName}
              onChange={(event) => {
                setSaved(false);
                setDraft({ ...draft, storeName: event.target.value });
              }}
            />
          </label>

          <label className="admin-field">
            <span>Frais de livraison (FCFA)</span>
            <input
              type="number"
              min={0}
              value={draft.deliveryFee}
              onChange={(event) => {
                setSaved(false);
                setDraft({ ...draft, deliveryFee: Number(event.target.value) });
              }}
            />
          </label>

          <label className="admin-field">
            <span>Code promo</span>
            <input
              type="text"
              value={draft.promoCode}
              onChange={(event) => {
                setSaved(false);
                setDraft({ ...draft, promoCode: event.target.value.toUpperCase() });
              }}
            />
          </label>

          <label className="admin-field">
            <span>Réduction du code promo (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={draft.promoPercent}
              onChange={(event) => {
                setSaved(false);
                setDraft({ ...draft, promoPercent: Number(event.target.value) });
              }}
            />
          </label>

          <label className="admin-field">
            <span>Numéro WhatsApp commerçant</span>
            <input
              type="text"
              value={draft.whatsapp}
              onChange={(event) => {
                setSaved(false);
                setDraft({ ...draft, whatsapp: event.target.value });
              }}
            />
          </label>

          <div className="admin-settings__actions">
            <button className="admin-btn admin-btn--solid" type="submit">
              Enregistrer
            </button>
            {saved ? <span className="admin-settings__saved">Réglages enregistrés.</span> : null}
          </div>
        </form>

        <div className="admin-settings__recap">
          <h2>Récapitulatif annuel des clients</h2>
          <p>
            À la fin de l&apos;année, chaque client reçoit par e-mail un résumé de ses achats
            (nombre de commandes, total dépensé, articles préférés). L&apos;envoi réel est fait par
            le backend ; ici on règle l&apos;option et on prévisualise le déclenchement.
          </p>
          <label className="admin-check">
            <input
              type="checkbox"
              checked={draft.yearlyRecap}
              onChange={(event) => {
                setSaved(false);
                setDraft({ ...draft, yearlyRecap: event.target.checked });
              }}
            />
            <span>Envoyer le récapitulatif annuel par e-mail à chaque client</span>
          </label>
          <div className="admin-settings__actions">
            <button
              className="admin-btn admin-btn--ghost"
              type="button"
              onClick={() => {
                saveAdminSettings(draft);
                setRecapSent(true);
              }}
            >
              Envoyer le récapitulatif maintenant (démo)
            </button>
            {recapSent ? (
              <span className="admin-settings__saved">
                Envoi simulé — le backend enverra les e-mails.
              </span>
            ) : null}
          </div>
        </div>

        <div className="admin-settings__danger">
          <h2>Données de démonstration</h2>
          <p>
            Les produits, commandes et clients du backoffice sont stockés dans ce navigateur.
            Réinitialiser remet les données de départ.
          </p>
          <button
            className="admin-suspend"
            type="button"
            onClick={() => {
              resetAdminState();
              setDraft(settings);
            }}
          >
            Réinitialiser les données
          </button>
        </div>
      </section>
    </>
  );
}
