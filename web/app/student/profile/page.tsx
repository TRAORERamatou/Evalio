"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch, errorMessage, isApiUnconfigured } from "../../../lib/api";
import { clearSession } from "../../../lib/auth";
import { DEMO_PROFILE, leaveStudentDemoMode, type StudentProfile } from "../../../lib/student";
import { useStudentResource } from "../_components/useStudentResource";
import { StAvatar, StBadge, StCard, StIcon, StNotice, StPageHead, StState } from "../_components/ui";
import { ConfirmDialog } from "../../_components/ConfirmDialog";
import { useToast } from "../../_components/ToastProvider";

export default function StudentProfilePage() {
  const router = useRouter();
  const { push } = useToast();
  const { data, loading, notice } = useStudentResource<StudentProfile>("/me", DEMO_PROFILE);
  const profile = data ?? DEMO_PROFILE;
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [form, setForm] = useState({ firstName: profile.firstName, lastName: profile.lastName, email: profile.email });

  useEffect(() => {
    setForm({ firstName: profile.firstName, lastName: profile.lastName, email: profile.email });
  }, [profile.firstName, profile.lastName, profile.email]);

  function logout() {
    leaveStudentDemoMode();
    clearSession();
    router.push("/login");
  }

  async function save() {
    setSaving(true);
    try {
      if (isApiUnconfigured()) throw new Error("API non configurée.");
      await apiFetch("/me", { method: "PATCH", body: JSON.stringify(form) });
      push("success", "Profil mis à jour.");
      setEditing(false);
    } catch (e) {
      push("error", `${errorMessage(e)} (si l’endpoint PATCH /me n’existe pas encore, il sera branché côté API).`);
    } finally { setSaving(false); }
  }

  if (loading) return <StState kind="loading" title="Chargement du profil..." />;

  return (
    <>
      <StPageHead title="Profil étudiant" eyebrow="Mon compte" />
      <StNotice tone="info">{notice}</StNotice>

      <StCard className="st-profile-hero">
        <div className="st-profile-hero__avatar">
          <StAvatar name={`${form.firstName} ${form.lastName}`} size="xl" />
          <span><StIcon name="check" size={14} /></span>
        </div>
        <h2 className="st-profile-name">{form.firstName} {form.lastName}</h2>
        <div className="st-profile-badges">
          <StBadge tone="success" dot>Étudiant</StBadge>
          <StBadge tone="neutral">{profile.cohort}</StBadge>
        </div>
      </StCard>

      <StCard>
        <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center"}}>
          <h2 className="st-section-title"><StIcon name="user" size={18} /> Coordonnées</h2>
          <button type="button" className="ui-btn ui-btn--ghost" onClick={() => setEditing(v=>!v)}>{editing ? "Annuler" : "Modifier"}</button>
        </div>
        {editing ? (
          <div className="ui-settings" style={{marginTop:12}}>
            <label className="ui-field"><span>Prénom</span><input value={form.firstName} onChange={e=>setForm({...form, firstName:e.target.value})} /></label>
            <label className="ui-field"><span>Nom</span><input value={form.lastName} onChange={e=>setForm({...form, lastName:e.target.value})} /></label>
            <label className="ui-field"><span>E-mail</span><input type="email" value={form.email} onChange={e=>setForm({...form, email:e.target.value})} /></label>
            <div className="ui-settings__actions"><button type="button" className="ui-btn ui-btn--primary" disabled={saving} onClick={() => void save()}>{saving ? "Enregistrement..." : "Enregistrer"}</button></div>
          </div>
        ) : (
          <>
            <div className="st-profile-row"><span className="st-profile-row__label"><StIcon name="mail" size={18} /><span><small>E-mail institutionnel</small>{profile.email}</span></span></div>
            <div className="st-profile-row"><span className="st-profile-row__label"><StIcon name="key" size={18} /><span><small>Matricule étudiant</small>{profile.studentId}</span></span></div>
          </>
        )}
      </StCard>

      <StCard>
        <h2 className="st-section-title"><StIcon name="book" size={18} /> Établissement</h2>
        <div className="st-profile-row">
          <span className="st-profile-row__label"><StIcon name="chart" size={18} /><span><strong>{profile.school}</strong><small>{profile.schoolDetail}</small></span></span>
        </div>
      </StCard>

      <div className="st-quick-grid">
        <Link className="st-quick-card" href="/student/settings"><StIcon name="settings" size={20} /><strong>Paramètres</strong></Link>
        <Link className="st-quick-card" href="/student/notifications"><StIcon name="bell" size={20} /><strong>Notifications</strong></Link>
      </div>

      <div className="st-profile-actions">
        <button type="button" className="st-button st-button--outline st-button--block" onClick={() => setConfirmLogout(true)}>
          <StIcon name="logout" size={16} /> Se déconnecter
        </button>
        <p className="st-results-footnote">Evalio Académique · Session sécurisée</p>
      </div>
      <ConfirmDialog open={confirmLogout} title="Se déconnecter ?" description="Votre session sera fermée sur cet appareil." confirmLabel="Déconnexion" danger onConfirm={logout} onCancel={() => setConfirmLogout(false)} />
    </>
  );
}
