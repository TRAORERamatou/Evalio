"use client";

import { useEffect, useState } from "react";
import { apiFetch, errorMessage, isApiUnconfigured } from "@/lib/api";
import { clearSession, storedRole } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "./ConfirmDialog";
import { useToast } from "./ToastProvider";

type Me = { firstName?: string; lastName?: string; email?: string; role?: string; studentId?: string; schoolId?: string };

export function GenericProfilePanel({ settingsHref, notificationsHref }: { settingsHref: string; notificationsHref: string }) {
  const router = useRouter();
  const { push } = useToast();
  const [me, setMe] = useState<Me | null>(null);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "" });
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  useEffect(() => {
    if (isApiUnconfigured()) { setMe({ role: storedRole() ?? undefined }); return; }
    apiFetch<Me>("/me").then((d) => { setMe(d); setForm({ firstName: d.firstName ?? "", lastName: d.lastName ?? "", email: d.email ?? "" }); }).catch(() => setMe({ role: storedRole() ?? undefined }));
  }, []);

  async function save() {
    setSaving(true);
    try {
      if (isApiUnconfigured()) throw new Error("API non configurée.");
      await apiFetch("/me", { method: "PATCH", body: JSON.stringify(form) });
      setMe((m) => ({ ...m, ...form }));
      setEditing(false);
      push("success", "Profil mis à jour.");
    } catch (e) { push("error", `${errorMessage(e)} (PATCH /me sera branché côté API si absent).`); }
    finally { setSaving(false); }
  }

  function logout() { clearSession(); router.push("/login"); }

  return (
    <div className="ui-settings">
      <section className="ui-settings__section">
        <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center"}}>
          <h2>Profil</h2>
          <button type="button" className="ui-btn ui-btn--ghost" onClick={() => setEditing(v=>!v)}>{editing ? "Annuler" : "Modifier"}</button>
        </div>
        <p className="ui-settings__hint">Rôle : <strong>{me?.role ?? "—"}</strong>{me?.studentId ? ` · Matricule : ${me.studentId}` : ""}</p>
        {editing ? (
          <>
            <label className="ui-field"><span>Prénom</span><input value={form.firstName} onChange={e=>setForm({...form, firstName:e.target.value})} /></label>
            <label className="ui-field"><span>Nom</span><input value={form.lastName} onChange={e=>setForm({...form, lastName:e.target.value})} /></label>
            <label className="ui-field"><span>E-mail</span><input type="email" value={form.email} onChange={e=>setForm({...form, email:e.target.value})} /></label>
            <div className="ui-settings__actions"><button type="button" className="ui-btn ui-btn--primary" disabled={saving} onClick={() => void save()}>{saving ? "Enregistrement..." : "Enregistrer"}</button></div>
          </>
        ) : (
          <div style={{display:"grid",gap:8,marginTop:12}}>
            <div><small className="ui-settings__hint">Nom</small><div>{(form.firstName || form.lastName) ? `${form.firstName} ${form.lastName}`.trim() : "—"}</div></div>
            <div><small className="ui-settings__hint">E-mail</small><div>{form.email || "—"}</div></div>
          </div>
        )}
      </section>
      <section className="ui-settings__section">
        <h2>Accès rapides</h2>
        <div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:12}}>
          <a className="ui-btn ui-btn--ghost" href={settingsHref}>Paramètres</a>
          <a className="ui-btn ui-btn--ghost" href={notificationsHref}>Notifications</a>
          <button type="button" className="ui-btn ui-btn--danger" onClick={() => setConfirmLogout(true)}>Se déconnecter</button>
        </div>
      </section>
      <ConfirmDialog open={confirmLogout} title="Se déconnecter ?" description="Votre session sera fermée sur cet appareil." confirmLabel="Déconnexion" danger onConfirm={logout} onCancel={() => setConfirmLogout(false)} />
    </div>
  );
}
