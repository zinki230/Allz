'use client';

import { useState } from 'react';
import { saveAdminSettings, useAdminState } from '@/lib/admin-store';
import { getAccessToken } from '@/lib/session';

const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

export default function AdminSettings() {
  const { settings } = useAdminState();
  const [draft, setDraft] = useState({ ...settings, yearlyRecap: settings.yearlyRecap ?? true });
  const [saved, setSaved] = useState(false);
  const [recapSending, setRecapSending] = useState(false);
  const [recapMessage, setRecapMessage] = useState('');
  const [recapError, setRecapError] = useState('');

  async function sendYearlyRecap() {
    const token = getAccessToken();
    if (!API || !token) {
      setRecapError('Session expirée. Reconnectez-vous.');
      return;
    }
    setRecapSending(true);
    setRecapMessage('');
    setRecapError('');
    try {
      saveAdminSettings(draft);
      const response = await fetch(`${API}/admin/reports/yearly-recap`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: '{}',
      });
      if (!response.ok) throw new Error('Envoi refusé par l’API.');
      const result = (await response.json()) as {
        year: number;
        customers: number;
        queued: number;
        failed: string[];
      };
      setRecapMessage(
        result.customers === 0
          ? `Aucun client avec commande en ${result.year}.`
          : `Récapitulatif ${result.year} envoyé à ${result.queued} client(s) sur ${result.customers}${result.failed.length ? ` (${result.failed.length} échec(s))` : ''}.`,
      );
    } catch (err: unknown) {
      setRecapError(err instanceof Error ? err.message : 'Envoi impossible.');
    } finally {
      setRecapSending(false);
    }
  }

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
            (nombre de commandes, total dépensé, article préféré). Le bouton ci-dessous lance
            l&apos;envoi réel des e-mails pour l&apos;année en cours.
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
              disabled={recapSending || !draft.yearlyRecap}
              onClick={() => void sendYearlyRecap()}
            >
              {recapSending ? 'Envoi en cours…' : 'Envoyer le récapitulatif maintenant'}
            </button>
            {recapMessage ? <span className="admin-settings__saved">{recapMessage}</span> : null}
            {recapError ? <span className="admin-settings__error">{recapError}</span> : null}
          </div>
        </div>
      </section>
    </>
  );
}
