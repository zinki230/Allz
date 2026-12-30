'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { getAccessToken } from '@/lib/session';

const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

type Order = { id: string; orderNumber: string; status: string; guestName: string | null };

const STATUSES = ['TO_PREPARE', 'READY', 'ASSIGNED', 'IN_TRANSIT', 'DELIVERED', 'FAILED', 'CANCELED', 'RETURNED'];

export default function AdminDeliveries() {
  const { isReady } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [create, setCreate] = useState({ orderId: '', zoneId: '', courierId: '' });
  const [statusUpd, setStatusUpd] = useState({ deliveryId: '', status: 'READY', note: '' });

  const loadOrders = useCallback(async () => {
    const token = getAccessToken();
    if (!API || !token) return;
    const res = await fetch(`${API}/orders/admin`, { headers: { authorization: `Bearer ${token}` } });
    if (res.ok) setOrders((await res.json()) as Order[]);
  }, []);

  useEffect(() => { if (isReady) void loadOrders(); }, [isReady, loadOrders]);

  async function createDelivery(e: React.FormEvent) {
    e.preventDefault();
    const token = getAccessToken();
    if (!API || !token) return;
    setError(''); setMsg('');
    const res = await fetch(`${API}/admin/orders/${create.orderId}/delivery`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ zoneId: create.zoneId, ...(create.courierId ? { courierId: create.courierId } : {}) }),
    });
    if (!res.ok) {
      let m = 'Création impossible.';
      try { const b = await res.json(); m = Array.isArray(b?.message) ? b.message.join(', ') : b?.message || m; } catch {}
      setError(m);
      return;
    }
    const d = await res.json();
    setMsg(`Livraison créée : ${d.id}`);
    setCreate({ orderId: '', zoneId: '', courierId: '' });
  }

  async function updateStatus(e: React.FormEvent) {
    e.preventDefault();
    const token = getAccessToken();
    if (!API || !token) return;
    setError(''); setMsg('');
    const res = await fetch(`${API}/admin/deliveries/${statusUpd.deliveryId}/status`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ status: statusUpd.status, ...(statusUpd.note ? { note: statusUpd.note } : {}) }),
    });
    if (!res.ok) {
      let m = 'Mise à jour impossible.';
      try { const b = await res.json(); m = Array.isArray(b?.message) ? b.message.join(', ') : b?.message || m; } catch {}
      setError(m);
      return;
    }
    setMsg('Statut mis à jour.');
  }

  return (
    <div className="admin-page">
      <h1 className="admin__title">Livraisons</h1>
      {error ? <p className="checkout__error" role="alert">{error}</p> : null}
      {msg ? <p style={{ color: 'green' }}>{msg}</p> : null}

      <section style={{ marginBottom: 24 }}>
        <h2>Créer une livraison pour une commande</h2>
        <form onSubmit={createDelivery} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select value={create.orderId} onChange={(e) => setCreate({ ...create, orderId: e.target.value })} required>
            <option value="">Commande</option>
            {orders.map((o) => <option key={o.id} value={o.id}>{o.orderNumber} — {o.guestName ?? '—'}</option>)}
          </select>
          <input placeholder="ID zone" value={create.zoneId} onChange={(e) => setCreate({ ...create, zoneId: e.target.value })} required />
          <input placeholder="ID coursier (optionnel)" value={create.courierId} onChange={(e) => setCreate({ ...create, courierId: e.target.value })} />
          <button type="submit" className="admin-btn admin-btn--solid admin-btn--sm">Créer</button>
        </form>
      </section>

      <section>
        <h2>Mettre à jour le statut d'une livraison</h2>
        <form onSubmit={updateStatus} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input placeholder="ID livraison" value={statusUpd.deliveryId} onChange={(e) => setStatusUpd({ ...statusUpd, deliveryId: e.target.value })} required />
          <select value={statusUpd.status} onChange={(e) => setStatusUpd({ ...statusUpd, status: e.target.value })}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <input placeholder="Note (optionnel)" value={statusUpd.note} onChange={(e) => setStatusUpd({ ...statusUpd, note: e.target.value })} />
          <button type="submit" className="admin-btn admin-btn--solid admin-btn--sm">Mettre à jour</button>
        </form>
      </section>
    </div>
  );
}
