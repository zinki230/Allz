'use client';

import { useCallback, useEffect, useState } from 'react';
import type { components } from '@allz/api-contracts';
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
type Summary = components['schemas']['ReportSummaryDto'];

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
  const [period, setPeriod] = useState<Period>('month');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    const token = getAccessToken();
    if (!API || !token) return;
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API}/admin/reports/summary?period=${period}`, {
        headers: { authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (!response.ok) {
        let message = 'Chargement des statistiques impossible.';
        try {
          const body = (await response.json()) as { message?: string | string[] };
          if (Array.isArray(body.message)) message = body.message.join(', ');
          else if (body.message) message = body.message;
        } catch {
          /* réponse API sans JSON */
        }
        throw new Error(message);
      }
      setSummary((await response.json()) as Summary);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chargement des statistiques impossible.');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    if (isReady) void load();
  }, [isReady, load]);

  return (
    <div className="admin-page admin-reports">
      <div className="admin-report__heading">
        <div>
          <h1 className="admin__title">Chiffres clés</h1>
          <p className="admin__sub">Ventes réalisées, commandes et niveau de stock.</p>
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
      {error ? (
        <p className="checkout__error" role="alert">
          {error}
        </p>
      ) : null}
      {loading && !summary ? <p className="admin-empty">Chargement des statistiques…</p> : null}
      {summary ? (
        <>
          <p className="admin-report__range">
            Du {new Date(summary.from).toLocaleDateString('fr-FR')} au{' '}
            {new Date(summary.to).toLocaleDateString('fr-FR')}
            {loading ? ' · Actualisation…' : ''}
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
    </div>
  );
}
