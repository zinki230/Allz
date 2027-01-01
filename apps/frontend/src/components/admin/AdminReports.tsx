'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { getAccessToken } from '@/lib/session';
import { formatCfa } from '@/lib/catalog';

const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');
const PERIODS = [
  ['day', 'Jour'],
  ['week', 'Semaine'],
  ['month', 'Mois'],
  ['quarter', 'Trimestre'],
  ['semester', 'Semestre'],
  ['year', 'Année'],
] as const;
type Period = (typeof PERIODS)[number][0];
type Summary = {
  period: string;
  from: string;
  to: string;
  orderCount: number;
  deliveredCount: number;
  revenue: number;
  unitsSold: number;
  stock: { onHand: number; reserved: number; available: number; lowStockVariants: number };
  series: Array<{ label: string; orders: number; revenue: number }>;
  generatedAt: string;
};

type SalesReport = {
  company: string;
  generatedAt: string;
  period: { from: string | null; to: string | null };
  orders: {
    total: number;
    valid: number;
    delivered: number;
    canceled: number;
    revenueValid: number;
    revenueDelivered: number;
    revenueAll: number;
    averageBasket: number;
    unitsSold: number;
  };
  byStatus: Array<{ status: string; count: number; total: number }>;
  byChannel: Array<{ channel: string; count: number; total: number }>;
  byDay: Array<{ date: string; count: number; revenue: number; units: number }>;
  topProducts: Array<{ productName: string; quantity: number; revenue: number; orders: number }>;
  topVariants: Array<{
    sku: string;
    variantName: string;
    productName: string;
    quantity: number;
    revenue: number;
  }>;
  byPayment: Array<{ provider: string; status: string; count: number; amount: number }>;
  byZone: Array<{ zone: string; city: string; count: number; revenue: number }>;
  stock: {
    totalRemaining: number;
    stockValue: number;
    outOfStock: number;
    lowStock: number;
    alerts: Array<{
      sku: string;
      productName: string;
      variantName: string;
      remaining: number;
      threshold: number;
      outOfStock: boolean;
    }>;
  };
};

const STATUS_LABELS: Record<string, string> = {
  AWAITING_REVIEW: 'En attente de vérification',
  AWAITING_PAYMENT: 'En attente de paiement',
  CONFIRMED: 'Confirmée',
  PROCESSING: 'En préparation',
  READY_FOR_DELIVERY: 'Prête à livrer',
  OUT_FOR_DELIVERY: 'En cours de livraison',
  DELIVERED: 'Livrée',
  CANCELED: 'Annulée',
  FAILED: 'Échouée',
  RETURNED: 'Retournée',
};

const CHANNEL_LABELS: Record<string, string> = {
  WEB_WHATSAPP: 'Boutique / WhatsApp',
  ANDROID_APP: 'Application Android',
  BACKOFFICE: 'Backoffice',
};

function dateInput(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function quantity(value: number) {
  return value.toLocaleString('fr-FR');
}

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <article className="admin-stat">
      <div className="admin-stat__head">
        <span>{label}</span>
      </div>
      <p className="admin-stat__value">{value}</p>
      <p className="admin-report__detail">{detail}</p>
    </article>
  );
}

function Chart({ summary, kind }: { summary: Summary; kind: 'orders' | 'revenue' }) {
  const values = summary.series.map((item) => (kind === 'orders' ? item.orders : item.revenue));
  const max = Math.max(...values, 1);
  const step = Math.max(1, Math.ceil(values.length / 8));
  return (
    <div className="admin-report-chart">
      <div
        className="admin-report-chart__bars"
        role="img"
        aria-label={kind === 'orders' ? 'Courbe des commandes' : 'Courbe du chiffre d’affaires'}
      >
        {summary.series.map((point, index) => (
          <div
            className="admin-report-chart__item"
            key={`${point.label}-${index}`}
            title={`${point.label} : ${kind === 'orders' ? point.orders : formatCfa(point.revenue)}`}
          >
            <span
              className={`admin-report-chart__bar${kind === 'revenue' ? ' is-revenue' : ''}`}
              style={{ height: `${Math.max(2, (values[index]! / max) * 100)}%` }}
            />
            {index % step === 0 || index === values.length - 1 ? (
              <small>{point.label}</small>
            ) : (
              <small aria-hidden="true">&nbsp;</small>
            )}
          </div>
        ))}
      </div>
      <p className="admin-report-chart__scale">
        {kind === 'orders'
          ? `Pic : ${max} commande${max > 1 ? 's' : ''}`
          : `Pic : ${formatCfa(max)}`}
      </p>
    </div>
  );
}

export default function AdminReports() {
  const { isReady } = useAuth();
  const today = new Date();
  const [from, setFrom] = useState(dateInput(new Date(today.getFullYear(), today.getMonth(), 1)));
  const [to, setTo] = useState(dateInput(today));
  const [report, setReport] = useState<SalesReport | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [period, setPeriod] = useState<Period>('month');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [summaryError, setSummaryError] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);

  const loadSummary = useCallback(async () => {
    const token = getAccessToken();
    if (!API || !token) return;
    setSummaryLoading(true);
    setSummaryError('');
    try {
      const response = await fetch(`${API}/admin/reports/summary?period=${period}`, {
        headers: { authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (!response.ok) throw new Error('Chargement des statistiques impossible.');
      setSummary((await response.json()) as Summary);
    } catch (cause) {
      setSummaryError(
        cause instanceof Error ? cause.message : 'Chargement des statistiques impossible.',
      );
    } finally {
      setSummaryLoading(false);
    }
  }, [period]);

  useEffect(() => {
    if (isReady) void loadSummary();
  }, [isReady, loadSummary]);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    const token = getAccessToken();
    if (!API || !token) return;
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    try {
      const res = await fetch(`${API}/admin/reports/sales?${params.toString()}`, {
        headers: { authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (!res.ok) {
        let message = 'Chargement impossible.';
        try {
          const body = (await res.json()) as { message?: string | string[] };
          message = Array.isArray(body?.message)
            ? body.message.join(', ')
            : (body?.message ?? message);
        } catch {
          // Réponse vide.
        }
        throw new Error(message);
      }
      setReport((await res.json()) as SalesReport);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erreur de génération.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-page admin-reports">
      <div className="no-print">
        <div className="admin-report__heading">
          <div>
            <h1 className="admin__title">Rapports et chiffres clés</h1>
            <p className="admin__sub">
              Ventes réalisées, commandes et niveau de stock. Générez aussi un document complet
              pour le management, la finance, le juridique ou la banque.
            </p>
          </div>
          <label className="admin-report__filter">
            Période
            <select value={period} onChange={(event) => setPeriod(event.target.value as Period)}>
              {PERIODS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {summaryError ? (
          <p className="checkout__error" role="alert">
            {summaryError}
          </p>
        ) : null}
        {summaryLoading && !summary ? (
          <p className="admin-empty">Chargement des statistiques…</p>
        ) : null}
        {summary ? (
          <>
            <p className="admin-report__range">
              Du {new Date(summary.from).toLocaleDateString('fr-FR')} au{' '}
              {new Date(summary.to).toLocaleDateString('fr-FR')}
              {summaryLoading ? ' · Actualisation…' : ''}
            </p>
            <section className="admin-report__metrics" aria-label="Indicateurs clés">
              <Metric
                label="Chiffre d’affaires réalisé"
                value={formatCfa(summary.revenue)}
                detail="Ventes livrées, montant final saisi"
              />
              <Metric
                label="Commandes reçues"
                value={String(summary.orderCount)}
                detail={`${summary.deliveredCount} livrée${summary.deliveredCount > 1 ? 's' : ''} sur la période`}
              />
              <Metric
                label="Articles vendus"
                value={String(summary.unitsSold)}
                detail="Quantités des commandes livrées"
              />
              <Metric
                label="Stock disponible"
                value={String(summary.stock.available)}
                detail={`${summary.stock.reserved} réservé${summary.stock.reserved > 1 ? 's' : ''} · ${summary.stock.onHand} en stock`}
              />
            </section>
            <section className="admin-report__charts">
              <article className="admin-card admin-report__chart-card">
                <h2>Commandes</h2>
                <Chart summary={summary} kind="orders" />
              </article>
              <article className="admin-card admin-report__chart-card">
                <h2>Chiffre d’affaires</h2>
                <Chart summary={summary} kind="revenue" />
              </article>
            </section>
            <article className="admin-card admin-report__stock">
              <h2>État du stock</h2>
              <p>
                {summary.stock.lowStockVariants} variante
                {summary.stock.lowStockVariants === 1 ? '' : 's'} au seuil de réapprovisionnement ou
                en dessous.
              </p>
            </article>
          </>
        ) : null}
        <h2 style={{ marginTop: 24 }}>Générer le rapport de statistiques et d’analyse</h2>
        <p className="admin__sub">
          Choisissez une période puis générez le document à imprimer ou à enregistrer en PDF.
        </p>
      </div>
      {error ? (
        <p className="checkout__error" role="alert">
          {error}
        </p>
      ) : null}
      <form
        onSubmit={run}
        className="no-print"
        style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16, alignItems: 'end' }}
      >
        <label className="admin-field">
          <span>Du</span>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="admin-field">
          <span>Au</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <button
          type="submit"
          className="admin-btn admin-btn--solid"
          disabled={loading || !isReady}
        >
          {loading ? 'Génération…' : 'Générer le rapport de ventes'}
        </button>
        {report ? (
          <button
            type="button"
            className="admin-btn admin-btn--ghost"
            onClick={() => window.print()}
          >
            Imprimer / Télécharger en PDF
          </button>
        ) : null}
      </form>

      {report ? (
        <article className="admin-report">
          <header className="admin-report__header">
            <div>
              <h2>{report.company} — Rapport de statistiques et d’analyse de ventes</h2>
              <p>
                Période : {report.period.from ?? 'début'} au {report.period.to ?? 'aujourd’hui'} ·
                Généré le {new Date(report.generatedAt).toLocaleString('fr-FR')}
              </p>
            </div>
            <div className="admin-report__stamp">
              <strong>{report.company}</strong>
              <span>Document confidentiel</span>
            </div>
          </header>

          <section className="admin-report__section">
            <h3>1. Indicateurs clés</h3>
            <div className="admin-report__grid">
              <div>
                <span>Chiffre d’affaires valide</span>
                <strong>{formatCfa(report.orders.revenueValid)}</strong>
              </div>
              <div>
                <span>Chiffre d’affaires livré</span>
                <strong>{formatCfa(report.orders.revenueDelivered)}</strong>
              </div>
              <div>
                <span>Commandes valides</span>
                <strong>{quantity(report.orders.valid)}</strong>
              </div>
              <div>
                <span>Panier moyen</span>
                <strong>{formatCfa(Math.round(report.orders.averageBasket))}</strong>
              </div>
              <div>
                <span>Articles vendus</span>
                <strong>{quantity(report.orders.unitsSold)}</strong>
              </div>
              <div>
                <span>Commandes annulées / échouées</span>
                <strong>{quantity(report.orders.canceled)}</strong>
              </div>
              <div>
                <span>Stock restant</span>
                <strong>{quantity(report.stock.totalRemaining)} unités</strong>
              </div>
              <div>
                <span>Valeur du stock au prix de vente</span>
                <strong>{formatCfa(report.stock.stockValue)}</strong>
              </div>
            </div>
          </section>

          <section className="admin-report__section">
            <h3>2. Répartition des commandes par statut</h3>
            <table className="admin-reported-table">
              <thead>
                <tr>
                  <th>Statut</th>
                  <th>Nombre</th>
                  <th>Montant</th>
                </tr>
              </thead>
              <tbody>
                {report.byStatus.map((row) => (
                  <tr key={row.status}>
                    <td>{STATUS_LABELS[row.status] ?? row.status}</td>
                    <td>{quantity(row.count)}</td>
                    <td>{formatCfa(row.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="admin-report__section">
            <h3>3. Canaux de vente</h3>
            <table className="admin-reported-table">
              <thead>
                <tr>
                  <th>Canal</th>
                  <th>Commandes</th>
                  <th>Montant</th>
                </tr>
              </thead>
              <tbody>
                {report.byChannel.map((row) => (
                  <tr key={row.channel}>
                    <td>{CHANNEL_LABELS[row.channel] ?? row.channel}</td>
                    <td>{quantity(row.count)}</td>
                    <td>{formatCfa(row.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {report.topProducts.length ? (
            <section className="admin-report__section">
              <h3>4. Meilleures ventes par produit</h3>
              <table className="admin-reported-table">
                <thead>
                  <tr>
                    <th>Produit</th>
                    <th>Quantité vendue</th>
                    <th>Chiffre d’affaires</th>
                  </tr>
                </thead>
                <tbody>
                  {report.topProducts.map((row) => (
                    <tr key={row.productName}>
                      <td>{row.productName}</td>
                      <td>{quantity(row.quantity)}</td>
                      <td>{formatCfa(row.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}

          {report.topVariants.length ? (
            <section className="admin-report__section">
              <h3>5. Meilleures ventes par variante</h3>
              <table className="admin-reported-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Produit / variante</th>
                    <th>Quantité</th>
                    <th>Chiffre d’affaires</th>
                  </tr>
                </thead>
                <tbody>
                  {report.topVariants.map((row) => (
                    <tr key={`${row.sku}-${row.variantName}`}>
                      <td>{row.sku}</td>
                      <td>
                        {row.productName} — {row.variantName}
                      </td>
                      <td>{quantity(row.quantity)}</td>
                      <td>{formatCfa(row.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}

          {report.byPayment.length ? (
            <section className="admin-report__section">
              <h3>6. Paiements enregistrés</h3>
              <table className="admin-reported-table">
                <thead>
                  <tr>
                    <th>Fournisseur</th>
                    <th>Statut</th>
                    <th>Nombre</th>
                    <th>Montant</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byPayment.map((row) => (
                    <tr key={`${row.provider}-${row.status}`}>
                      <td>{row.provider}</td>
                      <td>{row.status}</td>
                      <td>{quantity(row.count)}</td>
                      <td>{formatCfa(row.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}

          {report.byZone.length ? (
            <section className="admin-report__section">
              <h3>7. Livraisons par zone</h3>
              <table className="admin-reported-table">
                <thead>
                  <tr>
                    <th>Zone</th>
                    <th>Ville</th>
                    <th>Commandes</th>
                    <th>Montant</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byZone.map((row) => (
                    <tr key={row.zone}>
                      <td>{row.zone}</td>
                      <td>{row.city}</td>
                      <td>{quantity(row.count)}</td>
                      <td>{formatCfa(row.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}

          <section className="admin-report__section">
            <h3>8. Évolution journalière</h3>
            <table className="admin-reported-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Commandes</th>
                  <th>Unités vendues</th>
                  <th>Chiffre d’affaires</th>
                </tr>
              </thead>
              <tbody>
                {report.byDay.map((row) => (
                  <tr key={row.date}>
                    <td>{new Date(`${row.date}T00:00:00`).toLocaleDateString('fr-FR')}</td>
                    <td>{quantity(row.count)}</td>
                    <td>{quantity(row.units)}</td>
                    <td>{formatCfa(row.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="admin-report__section">
            <h3>9. Alertes de stock</h3>
            {report.stock.alerts.length ? (
              <table className="admin-reported-table">
                <thead>
                  <tr>
                    <th>Article</th>
                    <th>SKU</th>
                    <th>Restant</th>
                    <th>Seuil</th>
                  </tr>
                </thead>
                <tbody>
                  {report.stock.alerts.map((row) => (
                    <tr key={row.sku}>
                      <td>
                        {row.productName} — {row.variantName}
                      </td>
                      <td>{row.sku}</td>
                      <td>{row.outOfStock ? 'Rupture' : row.remaining}</td>
                      <td>{row.threshold}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p>Aucune alerte de stock sur la période.</p>
            )}
            <p>
              Synthèse : {report.stock.outOfStock} article(s) en rupture, {report.stock.lowStock}{' '}
              article(s) en stock bas.
            </p>
          </section>

          <section className="admin-report__section admin-report__note">
            <h3>Note méthodologique et usage</h3>
            <p>
              Ce rapport est établi à partir des commandes, paiements et stocks enregistrés dans la
              plateforme {report.company}. Les montants sont exprimés en francs CFA (XAF). Les
              commandes annulées, échouées ou retournées sont exclues du chiffre d’affaires valide
              et des quantités vendues. Le chiffre d’affaires livré correspond aux commandes au
              statut « Livrée ». Ce document peut servir de support d’analyse au gestionnaire
              financier, au manager, au service juridique et aux établissements bancaires.
            </p>
          </section>

          <footer className="admin-report__signatures">
            <div>
              <span>Le gestionnaire</span>
              <strong>Nom et signature</strong>
            </div>
            <div>
              <span>Le responsable financier</span>
              <strong>Nom et signature</strong>
            </div>
            <div>
              <span>Date d’établissement</span>
              <strong>{new Date(report.generatedAt).toLocaleDateString('fr-FR')}</strong>
            </div>
          </footer>
        </article>
      ) : null}
    </div>
  );
}
