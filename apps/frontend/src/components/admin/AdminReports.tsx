'use client';

import { useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { getAccessToken } from '@/lib/session';
import { formatCfa } from '@/lib/catalog';

const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

type Report = { count: number; byStatus: Array<{ status: string; _count: { _all: number }; _sum: { total: string | number | null } }>; generatedAt: string };

export default function AdminReports() {
  const { isReady } = useAuth();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    const token = getAccessToken();
    if (!API || !token) return;
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const res = await fetch(`${API}/admin/reports/orders?${params.toString()}`, {
      headers: { authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      let m = 'Chargement impossible.';
      try { const b = await res.json(); m = Array.isArray(b?.message) ? b.message.join(', ') : b?.message || m; } catch {}
      setError(m);
      setLoading(false);
      return;
    }
    setReport((await res.json()) as Report);
    setLoading(false);
  }

  return (
    <div className="admin-page">
      <h1 className="admin__title">Rapports de commandes</h1>
      {error ? <p className="checkout__error" role="alert">{error}</p> : null}
      <form onSubmit={run} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        <label>Du <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>Au <input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <button type="submit" className="admin-btn admin-btn--solid admin-btn--sm" disabled={loading || !isReady}>
          {loading ? 'Chargement…' : 'Générer'}
        </button>
      </form>
      {report ? (
        <div>
          <p><strong>{report.count}</strong> commandes · généré le {new Date(report.generatedAt).toLocaleString('fr-FR')}</p>
          <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th>Statut</th><th>Nombre</th><th>Total</th></tr></thead>
            <tbody>
              {report.byStatus.map((row) => (
                <tr key={row.status}>
                  <td>{row.status}</td>
                  <td>{row._count._all}</td>
                  <td>{row._sum.total != null ? formatCfa(Number(row._sum.total)) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
