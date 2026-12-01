"use client";

import { useEffect, useState } from "react";
import { apiFetch, errorMessage, isApiUnconfigured } from "@/lib/api";
import { useToast } from "./ToastProvider";

type Notif = { id: string; title: string; body?: string; readAt?: string | null; createdAt?: string };

export function NotificationsPanel() {
  const { push } = useToast();
  const [items, setItems] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      if (isApiUnconfigured()) { setItems([]); return; }
      const data = await apiFetch<Notif[] | { items?: Notif[]; data?: Notif[] }>("/notifications?limit=30");
      const arr = Array.isArray(data) ? data : Array.isArray(data.items) ? data.items : Array.isArray(data.data) ? data.data : [];
      setItems(arr);
    } catch (e) {
      setError(errorMessage(e));
    } finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  async function markRead(id: string) {
    try {
      if (!isApiUnconfigured()) await apiFetch(`/notifications/${id}/read`, { method: "PATCH" });
      setItems((prev) => prev.map((n) => n.id === id ? { ...n, readAt: n.readAt ?? new Date().toISOString() } : n));
    } catch (e) { push("error", errorMessage(e)); }
  }

  async function markAll() {
    try {
      if (!isApiUnconfigured()) await apiFetch("/notifications/read-all", { method: "POST" });
      const now = new Date().toISOString();
      setItems((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? now })));
      push("success", "Toutes les notifications sont marquées comme lues.");
    } catch (e) { push("error", errorMessage(e)); }
  }

  return (
    <div className="ui-notifs">
      <div className="ui-notifs__head">
        <div>
          <h1>Notifications</h1>
          <p>Centre de notifications (E2). Le branchement API sera activé dès que les endpoints seront disponibles.</p>
        </div>
        <button type="button" className="ui-btn ui-btn--ghost" onClick={() => void markAll()} disabled={items.length === 0}>Tout marquer comme lu</button>
      </div>
      {loading ? <p className="ui-state">Chargement des notifications...</p> : null}
      {error ? <p className="ui-state ui-state--error" role="alert">{error}</p> : null}
      {!loading && !error && items.length === 0 ? (
        <div className="ui-empty">
          <h2>Aucune notification</h2>
          <p>Quand l’API notifications sera branchée, vous verrez ici les alertes de cours, évaluations, résultats et administration.</p>
        </div>
      ) : null}
      <ul className="ui-notifs__list">
        {items.map((n) => (
          <li key={n.id} className={`ui-notif ${n.readAt ? "ui-notif--read" : ""}`}>
            <div className="ui-notif__body">
              <strong>{n.title}</strong>
              {n.body ? <p>{n.body}</p> : null}
              {n.createdAt ? <small>{new Date(n.createdAt).toLocaleString()}</small> : null}
            </div>
            {!n.readAt ? <button type="button" className="ui-btn ui-btn--ghost" onClick={() => void markRead(n.id)}>Marquer lu</button> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
