'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { getAccessToken } from '@/lib/session';
import AdminTableScroll from '@/components/admin/AdminTableScroll';

const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

type Warehouse = {
  id: string;
  code: string;
  name: string;
  city: string;
  address: string | null;
  isActive: boolean;
};

type WarehouseStock = {
  warehouseId: string;
  code: string;
  name: string;
  city: string;
  onHand: number;
  reserved: number;
  reorderLevel: number;
  available: number;
};

type StockItem = {
  variantId: string;
  sku: string;
  variantName: string;
  productId: string;
  productName: string;
  productStatus: string;
  price: number;
  totalOnHand: number;
  sold: number;
  reserved: number;
  remaining: number;
  threshold: number;
  lowStock: boolean;
  outOfStock: boolean;
  warehouses: WarehouseStock[];
};

type Overview = {
  warehouses: Warehouse[];
  items: StockItem[];
  alerts: StockItem[];
  generatedAt: string;
};

type Movement = {
  id: string;
  type: string;
  quantity: number;
  reason: string;
  referenceType: string | null;
  referenceId: string | null;
  createdAt: string;
  variant: { sku: string; name: string };
  warehouse: { code: string; name: string };
  actor: { fullName: string } | null;
  canUndo: boolean;
};

const MOVEMENT_LABELS: Record<string, string> = {
  RECEIPT: 'Entrée',
  ISSUE: 'Sortie',
  ADJUSTMENT: 'Ajustement',
  RESERVATION: 'Réservation',
  RELEASE: 'Libération',
  SALE: 'Vente',
  RETURN: 'Retour',
};

async function apiError(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string | string[] };
    if (Array.isArray(body.message) && body.message.length) return body.message.join(', ');
    if (typeof body.message === 'string' && body.message.trim()) return body.message;
  } catch {
    // Réponse vide.
  }
  return fallback;
}

export default function AdminStock() {
  const { isReady } = useAuth();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [warehouseDrafts, setWarehouseDrafts] = useState<
    Record<string, { code: string; name: string; city: string; address: string }>
  >({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [showGlobal, setShowGlobal] = useState(false);

  const [adjust, setAdjust] = useState({
    variantId: '',
    warehouseId: '',
    type: 'RECEIPT' as 'RECEIPT' | 'ISSUE',
    quantity: '',
    reason: '',
  });
  const [transfer, setTransfer] = useState({
    variantId: '',
    fromWarehouseId: '',
    toWarehouseId: '',
    quantity: '',
    reason: '',
  });

  const load = useCallback(async () => {
    const token = getAccessToken();
    if (!API || !token) {
      setError('Reconnectez-vous pour gérer le stock.');
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const headers = { authorization: `Bearer ${token}` };
      const [overviewResponse, movementsResponse, warehousesResponse] = await Promise.all([
        fetch(`${API}/admin/inventory/overview`, { headers, cache: 'no-store' }),
        fetch(`${API}/admin/inventory/movements`, { headers, cache: 'no-store' }),
        fetch(`${API}/admin/warehouses`, { headers, cache: 'no-store' }),
      ]);
      if (!overviewResponse.ok)
        throw new Error(await apiError(overviewResponse, 'Impossible de charger le stock.'));
      const nextOverview = (await overviewResponse.json()) as Overview;
      setOverview(nextOverview);
      if (movementsResponse.ok) setMovements((await movementsResponse.json()) as Movement[]);
      const list = warehousesResponse.ok
        ? ((await warehousesResponse.json()) as Warehouse[])
        : nextOverview.warehouses;
      setWarehouses(list);
      setWarehouseDrafts(
        Object.fromEntries(
          list.map((warehouse) => [
            warehouse.id,
            {
              code: warehouse.code,
              name: warehouse.name,
              city: warehouse.city,
              address: warehouse.address ?? '',
            },
          ]),
        ),
      );
      setAdjust((current) => ({
        ...current,
        warehouseId:
          current.warehouseId && list.some((warehouse) => warehouse.id === current.warehouseId)
            ? current.warehouseId
            : (list[0]?.id ?? ''),
      }));
      setTransfer((current) => ({
        ...current,
        fromWarehouseId:
          current.fromWarehouseId &&
          list.some((warehouse) => warehouse.id === current.fromWarehouseId)
            ? current.fromWarehouseId
            : (list[0]?.id ?? ''),
        toWarehouseId:
          current.toWarehouseId && list.some((warehouse) => warehouse.id === current.toWarehouseId)
            ? current.toWarehouseId
            : (list.find((warehouse) => warehouse.id !== (current.fromWarehouseId || list[0]?.id))
                ?.id ?? ''),
      }));
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erreur de chargement.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isReady) return;
    void load();
  }, [isReady, load]);

  const filteredItems = useMemo(() => {
    const items = overview?.items ?? [];
    const value = query.trim().toLowerCase();
    if (!value) return items;
    return items.filter((item) =>
      `${item.productName} ${item.variantName} ${item.sku}`.toLowerCase().includes(value),
    );
  }, [overview, query]);

  const totals = useMemo(() => {
    const items = overview?.items ?? [];
    return {
      variants: items.length,
      onHand: items.reduce((sum, item) => sum + item.totalOnHand, 0),
      sold: items.reduce((sum, item) => sum + item.sold, 0),
      remaining: items.reduce((sum, item) => sum + item.remaining, 0),
      alerts: items.filter((item) => item.lowStock).length,
    };
  }, [overview]);

  async function runAction(action: () => Promise<void>, success: string) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(success);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Action impossible.');
    } finally {
      setBusy(false);
    }
  }

  async function submitAdjust(event: React.FormEvent) {
    event.preventDefault();
    const token = getAccessToken();
    if (!API || !token) return setError('Reconnectez-vous pour modifier le stock.');
    await runAction(async () => {
      const response = await fetch(`${API}/admin/inventory/adjust`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          variantId: adjust.variantId,
          warehouseId: adjust.warehouseId,
          type: adjust.type,
          quantity: Number(adjust.quantity),
          reason: adjust.reason.trim(),
        }),
      });
      if (!response.ok)
        throw new Error(await apiError(response, 'Enregistrement du mouvement impossible.'));
      setAdjust({ ...adjust, quantity: '', reason: '' });
    }, adjust.type === 'RECEIPT' ? 'Entrée de stock enregistrée.' : 'Sortie de stock enregistrée.');
  }

  async function submitTransfer(event: React.FormEvent) {
    event.preventDefault();
    const token = getAccessToken();
    if (!API || !token) return setError('Reconnectez-vous pour transférer du stock.');
    await runAction(async () => {
      const response = await fetch(`${API}/admin/inventory/transfer`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          variantId: transfer.variantId,
          fromWarehouseId: transfer.fromWarehouseId,
          toWarehouseId: transfer.toWarehouseId,
          quantity: Number(transfer.quantity),
          reason: transfer.reason.trim(),
        }),
      });
      if (!response.ok) throw new Error(await apiError(response, 'Transfert impossible.'));
      setTransfer({ ...transfer, quantity: '', reason: '' });
    }, 'Transfert enregistré.');
  }

  async function saveWarehouse(warehouseId: string) {
    const draft = warehouseDrafts[warehouseId];
    if (!draft) return;
    const token = getAccessToken();
    if (!API || !token) return setError('Reconnectez-vous pour modifier l’entrepôt.');
    await runAction(async () => {
      const response = await fetch(`${API}/admin/warehouses/${warehouseId}`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify(draft),
      });
      if (!response.ok) throw new Error(await apiError(response, 'Modification impossible.'));
    }, 'Entrepôt mis à jour.');
  }

  async function undoMovement(movement: Movement) {
    if (
      !window.confirm(
        `Annuler ${MOVEMENT_LABELS[movement.type] ?? movement.type} de ${movement.quantity} × ${movement.variant.sku} ?`,
      )
    )
      return;
    const token = getAccessToken();
    if (!API || !token) return setError('Reconnectez-vous pour annuler cette action.');
    await runAction(async () => {
      const response = await fetch(`${API}/admin/inventory/movements/${movement.id}/undo`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(await apiError(response, 'Annulation impossible.'));
    }, 'Action annulée.');
  }

  const warehouseColumns = overview?.warehouses ?? warehouses;

  return (
    <div className="admin-page">
      <h1 className="admin__title">Stock global</h1>
      <p className="admin__sub">
        Stock approvisionné, quantités écoulées, stock restant et répartition entre les entrepôts.
      </p>
      {error ? (
        <p className="checkout__error" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="admin-sub">
          {notice}
        </p>
      ) : null}

      <div className="admin-stats" style={{ marginBottom: 20 }}>
        <div className="admin-stat">
          <span className="admin-stat__head">Articles suivis</span>
          <strong className="admin-stat__value">{totals.variants}</strong>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__head">Total approvisionné</span>
          <strong className="admin-stat__value">{totals.onHand}</strong>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__head">Écoulé</span>
          <strong className="admin-stat__value">{totals.sold}</strong>
        </div>
        <div className={`admin-stat${totals.alerts ? ' admin-stat--orange' : ''}`}>
          <span className="admin-stat__head">Restant / alertes</span>
          <strong className="admin-stat__value">
            {totals.remaining} · {totals.alerts}
          </strong>
        </div>
      </div>

      {overview?.alerts.length ? (
        <section className="admin-card" style={{ marginBottom: 20, borderColor: '#e6a23c' }}>
          <header className="admin-card__head">
            <h2>Alertes de rupture de stock</h2>
            <span className="admin-status-tag is-attente">{overview.alerts.length}</span>
          </header>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {overview.alerts.slice(0, 12).map((item) => (
              <li key={item.variantId} style={{ marginBottom: 4 }}>
                <strong>{item.productName}</strong> — {item.variantName} ({item.sku}) :{' '}
                {item.outOfStock ? 'rupture' : `${item.remaining} restant(s)`} (seuil {item.threshold})
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="admin-card" style={{ marginBottom: 20 }}>
        <header className="admin-card__head">
          <h2>Stock global</h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="admin-btn admin-btn--ghost admin-btn--sm"
              type="button"
              aria-expanded={showGlobal}
              onClick={() => setShowGlobal((current) => !current)}
            >
              {showGlobal ? 'Masquer la liste' : `Afficher la liste (${totals.variants})`}
            </button>
            <button
              className="admin-btn admin-btn--ghost admin-btn--sm"
              type="button"
              onClick={() => void load()}
              disabled={loading}
            >
              Actualiser
            </button>
          </div>
        </header>
        {showGlobal ? (
          <input
            className="admin-input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher un article, une variante ou un SKU"
            aria-label="Rechercher dans le stock"
            style={{ marginBottom: 12 }}
          />
        ) : null}
        {!showGlobal ? null : loading && !overview ? (
          <p>Chargement…</p>
        ) : (
          <AdminTableScroll>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Article</th>
                  <th>Approvisionné</th>
                  <th>Écoulé</th>
                  <th>Restant</th>
                  <th>Réservé</th>
                  {warehouseColumns.map((warehouse) => (
                    <th key={warehouse.id}>{warehouse.name}</th>
                  ))}
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr key={item.variantId}>
                    <td>
                      <strong>{item.productName}</strong>
                      <br />
                      <small>
                        {item.variantName} · {item.sku}
                      </small>
                    </td>
                    <td>{item.totalOnHand}</td>
                    <td>{item.sold}</td>
                    <td>{item.remaining}</td>
                    <td>{item.reserved}</td>
                    {warehouseColumns.map((warehouse) => {
                      const stock = item.warehouses.find(
                        (row) => row.warehouseId === warehouse.id,
                      );
                      return <td key={warehouse.id}>{stock ? stock.onHand : 0}</td>;
                    })}
                    <td>
                      {item.outOfStock ? (
                        <span className="admin-status-tag is-echec">Rupture</span>
                      ) : item.lowStock ? (
                        <span className="admin-status-tag is-attente">Stock bas</span>
                      ) : (
                        <span className="admin-status-tag is-livre">OK</span>
                      )}
                    </td>
                  </tr>
                ))}
                {!filteredItems.length ? (
                  <tr>
                    <td colSpan={6 + warehouseColumns.length} className="admin-empty">
                      Aucun article trouvé.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </AdminTableScroll>
        )}
      </section>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 16,
          marginBottom: 20,
        }}
      >
        <section className="admin-card">
          <header className="admin-card__head">
            <h2>Mouvement de stock</h2>
          </header>
          <form onSubmit={submitAdjust} className="admin-team-form">
            <label className="admin-field">
              <span>Article</span>
              <select
                className="admin-select"
                value={adjust.variantId}
                onChange={(event) => setAdjust({ ...adjust, variantId: event.target.value })}
                required
              >
                <option value="">Choisir un article</option>
                {(overview?.items ?? []).map((item) => (
                  <option key={item.variantId} value={item.variantId}>
                    {item.productName} — {item.variantName} ({item.sku})
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Entrepôt</span>
              <select
                className="admin-select"
                value={adjust.warehouseId}
                onChange={(event) => setAdjust({ ...adjust, warehouseId: event.target.value })}
                required
              >
                <option value="">Choisir un entrepôt</option>
                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name} ({warehouse.city})
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Type</span>
              <select
                className="admin-select"
                value={adjust.type}
                onChange={(event) =>
                  setAdjust({
                    ...adjust,
                    type: event.target.value as 'RECEIPT' | 'ISSUE',
                  })
                }
              >
                <option value="RECEIPT">Entrée (approvisionnement)</option>
                <option value="ISSUE">Sortie (ajustement négatif)</option>
              </select>
            </label>
            <label className="admin-field">
              <span>Quantité</span>
              <input
                type="number"
                min={1}
                value={adjust.quantity}
                onChange={(event) => setAdjust({ ...adjust, quantity: event.target.value })}
                required
              />
            </label>
            <label className="admin-field">
              <span>Motif</span>
              <input
                value={adjust.reason}
                onChange={(event) => setAdjust({ ...adjust, reason: event.target.value })}
                maxLength={300}
                required
              />
            </label>
            <button className="admin-btn admin-btn--solid" type="submit" disabled={busy}>
              {busy ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </form>
        </section>

        <section className="admin-card">
          <header className="admin-card__head">
            <h2>Transfert entre entrepôts</h2>
          </header>
          <form onSubmit={submitTransfer} className="admin-team-form">
            <label className="admin-field">
              <span>Article</span>
              <select
                className="admin-select"
                value={transfer.variantId}
                onChange={(event) => setTransfer({ ...transfer, variantId: event.target.value })}
                required
              >
                <option value="">Choisir un article</option>
                {(overview?.items ?? []).map((item) => (
                  <option key={item.variantId} value={item.variantId}>
                    {item.productName} — {item.variantName} ({item.sku})
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Depuis</span>
              <select
                className="admin-select"
                value={transfer.fromWarehouseId}
                onChange={(event) =>
                  setTransfer({ ...transfer, fromWarehouseId: event.target.value })
                }
                required
              >
                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name} ({warehouse.city})
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Vers</span>
              <select
                className="admin-select"
                value={transfer.toWarehouseId}
                onChange={(event) => setTransfer({ ...transfer, toWarehouseId: event.target.value })}
                required
              >
                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name} ({warehouse.city})
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Quantité</span>
              <input
                type="number"
                min={1}
                value={transfer.quantity}
                onChange={(event) => setTransfer({ ...transfer, quantity: event.target.value })}
                required
              />
            </label>
            <label className="admin-field">
              <span>Motif</span>
              <input
                value={transfer.reason}
                onChange={(event) => setTransfer({ ...transfer, reason: event.target.value })}
                maxLength={300}
                placeholder="Ex. Réassort Douala"
                required
              />
            </label>
            <button className="admin-btn admin-btn--solid" type="submit" disabled={busy}>
              {busy ? 'Transfert…' : 'Transférer'}
            </button>
          </form>
        </section>
      </div>

      <section className="admin-card" style={{ marginBottom: 20 }}>
        <header className="admin-card__head">
          <h2>Entrepôts</h2>
        </header>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 12,
          }}
        >
          {warehouses.map((warehouse) => {
            const draft = warehouseDrafts[warehouse.id] ?? {
              code: warehouse.code,
              name: warehouse.name,
              city: warehouse.city,
              address: warehouse.address ?? '',
            };
            return (
              <div key={warehouse.id} className="admin-card" style={{ margin: 0 }}>
                <header className="admin-card__head">
                  <h2>{warehouse.name}</h2>
                </header>
                <div className="admin-team-form">
                  <label className="admin-field">
                    <span>Code</span>
                    <input
                      value={draft.code}
                      onChange={(event) =>
                        setWarehouseDrafts((current) => ({
                          ...current,
                          [warehouse.id]: { ...draft, code: event.target.value },
                        }))
                      }
                      maxLength={60}
                    />
                  </label>
                  <label className="admin-field">
                    <span>Nom</span>
                    <input
                      value={draft.name}
                      onChange={(event) =>
                        setWarehouseDrafts((current) => ({
                          ...current,
                          [warehouse.id]: { ...draft, name: event.target.value },
                        }))
                      }
                      maxLength={160}
                    />
                  </label>
                  <label className="admin-field">
                    <span>Ville</span>
                    <input
                      value={draft.city}
                      onChange={(event) =>
                        setWarehouseDrafts((current) => ({
                          ...current,
                          [warehouse.id]: { ...draft, city: event.target.value },
                        }))
                      }
                      maxLength={120}
                    />
                  </label>
                  <label className="admin-field">
                    <span>Adresse</span>
                    <input
                      value={draft.address}
                      onChange={(event) =>
                        setWarehouseDrafts((current) => ({
                          ...current,
                          [warehouse.id]: { ...draft, address: event.target.value },
                        }))
                      }
                      maxLength={500}
                    />
                  </label>
                  <button
                    className="admin-btn admin-btn--solid admin-btn--sm"
                    type="button"
                    disabled={busy}
                    onClick={() => void saveWarehouse(warehouse.id)}
                  >
                    Enregistrer
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="admin-card">
        <header className="admin-card__head">
          <h2>Derniers mouvements</h2>
          <span className="admin-sub">Chaque entrée, sortie ou transfert peut être annulé.</span>
        </header>
        {movements.length === 0 ? (
          <p className="admin-empty">Aucun mouvement enregistré.</p>
        ) : (
          <AdminTableScroll>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Article</th>
                  <th>Entrepôt</th>
                  <th>Type</th>
                  <th>Qté</th>
                  <th>Motif</th>
                  <th>Acteur</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((movement) => (
                  <tr key={movement.id}>
                    <td>{new Date(movement.createdAt).toLocaleString('fr-FR')}</td>
                    <td>
                      {movement.variant.sku} — {movement.variant.name}
                    </td>
                    <td>{movement.warehouse.name}</td>
                    <td>{MOVEMENT_LABELS[movement.type] ?? movement.type}</td>
                    <td>{movement.quantity}</td>
                    <td>{movement.reason}</td>
                    <td>{movement.actor?.fullName ?? '—'}</td>
                    <td>
                      {movement.canUndo ? (
                        <button
                          className="admin-btn admin-btn--ghost admin-btn--sm"
                          type="button"
                          disabled={busy}
                          onClick={() => void undoMovement(movement)}
                        >
                          Annuler
                        </button>
                      ) : (
                        <span className="admin-sub">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableScroll>
        )}
      </section>
    </div>
  );
}
