"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import {
  demoUsers,
  makeDemoLog,
  mutateSuper,
  normalizeUsers,
  updateDemoState,
  type SuperUser,
} from "../../../../lib/super-admin";
import { useSuperResource } from "../../_components/useSuperResource";
import {
  SaAvatar,
  SaBadge,
  SaCard,
  SaConfirmDialog,
  SaIcon,
  SaNotice,
  SaState,
} from "../../_components/ui";

/** SA-07 — Fiche identité et sécurité d'un compte (sans résultat d'évaluation). */
export default function UserDetailPage() {
  const params = useParams<{ userId: string }>();
  const userId = params?.userId ?? "";
  const { data: users, loading, notice, refresh } = useSuperResource(
    "/super/users",
    normalizeUsers,
    demoUsers,
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");

  const user = users?.find((item) => item.id === userId) ?? null;

  async function setActive(active: boolean) {
    if (user === null) return;
    setBusy(true);
    const result = await mutateSuper<SuperUser[]>(
      `/super/users/${encodeURIComponent(user.id)}`,
      { method: "PATCH", body: JSON.stringify({ isActive: active }) },
      () => updateDemoState((state) => ({
        ...state,
        users: state.users.map((item) =>
          item.id === user.id
            ? {
                ...item,
                isActive: active,
                deactivatedNote: active ? "" : `Désactivé le ${new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date())} par Super Admin`,
                sessions: active ? item.sessions : [],
              }
            : item,
        ),
        logs: active
          ? state.logs
          : [
              makeDemoLog(
                "Désactivation Compte",
                "DÉSACTIVATION",
                `${user.firstName} ${user.lastName}`,
                `Fermeture de session immédiate du compte • RNE ${user.schoolRne}`,
                "access",
              ),
              ...state.logs,
            ],
      })).users,
      (raw) => normalizeUsers(raw),
    );
    setConfirmOpen(false);
    setBusy(false);
    setFeedback(`${active ? "Compte réactivé" : "Compte désactivé"}. ${result.notice}`);
    refresh();
  }

  function resetSessions() {
    if (user === null) return;
    // Le contrat API ne définit pas de route de réinitialisation : action locale explicite.
    updateDemoState((state) => ({
      ...state,
      users: state.users.map((item) => (item.id === user.id ? { ...item, sessions: [] } : item)),
    }));
    setFeedback("Sessions réinitialisées en mode démonstration (aucun endpoint dédié dans le contrat API).");
    refresh();
  }

  if (loading) return <SaState kind="loading" title="Chargement du compte" />;
  if (user === null) {
    return (
      <div>
        <Link className="sa-back-link" href="/super-admin/users">
          <SaIcon name="arrowLeft" size={16} /> Retour aux comptes
        </Link>
        <SaState kind="empty" title="Compte introuvable" description="Cet identifiant ne correspond à aucun compte du parc." />
      </div>
    );
  }

  const fullName = `${user.firstName} ${user.lastName}`;

  return (
    <div className="sa-page">
      <Link className="sa-back-link" href="/super-admin/users">
        <SaIcon name="arrowLeft" size={16} /> Retour aux comptes
      </Link>

      {notice !== "" && <SaNotice>Données de démonstration — {notice}</SaNotice>}
      {feedback !== "" && <SaNotice>{feedback}</SaNotice>}
      {!user.isActive && <SaNotice tone="error">{user.deactivatedNote || "Ce compte est désactivé."}</SaNotice>}

      <SaCard className="sa-user-hero">
        <div className="sa-user-hero__top">
          <SaAvatar name={fullName} size="xl" tone="primary" verified />
          <div className="sa-user-hero__identity">
            <h1>{fullName}</h1>
            <span>{user.email}</span>
          </div>
          <SaBadge tone={user.isActive ? "success" : "neutral"} dot>{user.isActive ? "ACTIF" : "INACTIF"}</SaBadge>
        </div>

        <div className="sa-user-facts">
          <div>
            <span className="sa-fact-icon"><SaIcon name="users" size={16} /></span>
            <div>
              <span className="sa-eyebrow">RÔLE ACADÉMIQUE</span>
              <strong>{user.roleLabel}</strong>
            </div>
            <SaBadge tone="neutral">{user.cycle || "—"}</SaBadge>
          </div>
          <div>
            <span className="sa-fact-icon"><SaIcon name="bank" size={16} /></span>
            <div>
              <span className="sa-eyebrow">ÉTABLISSEMENT RATTACHÉ</span>
              <strong>{user.schoolName}</strong>
              <span>{user.schoolRne !== "" ? `RNE ${user.schoolRne}` : "—"}{user.schoolRegion !== "" ? ` • ${user.schoolRegion}` : ""}</span>
            </div>
          </div>
          <div>
            <span className="sa-fact-icon"><SaIcon name="clock" size={16} /></span>
            <div>
              <span className="sa-eyebrow">DERNIÈRE CONNEXION</span>
              <strong>{user.lastConnection || "—"}</strong>
            </div>
          </div>
        </div>
      </SaCard>

      <SaCard>
        <div className="sa-section-head">
          <h2 className="sa-section-title"><SaIcon name="shield" size={18} /> Sécurité &amp; Sessions</h2>
          <span className="sa-health-dot" />
        </div>
        <div className="sa-security-row">
          <span className="sa-security-row__icon sa-security-row__icon--dark"><SaIcon name="key" size={18} /></span>
          <div>
            <strong>Authentification via SSO Éducation</strong>
            <span>{user.ssoProvider || "Non configuré"}</span>
          </div>
          <SaIcon name="verify" size={18} />
        </div>
        <div className="sa-security-row">
          <span className="sa-security-row__icon"><SaIcon name="phone" size={18} /></span>
          <div>
            <strong>{user.sessions.length} session{user.sessions.length > 1 ? "s" : ""} mobile active{user.sessions.length > 1 ? "s" : ""}</strong>
            {user.sessions.length === 0 ? (
              <span>Aucune session active</span>
            ) : (
              user.sessions.map((session, index) => (
                <span key={`${session.device}-${index}`}>
                  {session.device} • {session.place} • IP {session.ip} • {session.started}
                </span>
              ))
            )}
          </div>
          {user.sessions.length > 0 && <SaBadge tone="success" dot>En cours</SaBadge>}
        </div>
      </SaCard>

      <SaCard className="sa-warning-card">
        <span className="sa-warning-card__icon"><SaIcon name="shield" size={20} /></span>
        <div>
          <strong>La désactivation ferme les sessions. Données conservées.</strong>
          <p>
            Le compte ne pourra plus se connecter. Ses évaluations et relevés
            restent archivés pour le jury.
          </p>
        </div>
      </SaCard>

      <div className="sa-detail-actions">
        <button type="button" className="sa-button sa-button--muted sa-button--wide" onClick={resetSessions}>
          <SaIcon name="refresh" size={17} /> Réinitialiser les sessions actives
        </button>
        {user.isActive ? (
          <button type="button" className="sa-button sa-button--danger-soft sa-button--wide" onClick={() => setConfirmOpen(true)}>
            <SaIcon name="ban" size={17} /> Désactiver le compte
          </button>
        ) : (
          <button type="button" className="sa-button sa-button--primary sa-button--wide" onClick={() => void setActive(true)} disabled={busy}>
            <SaIcon name="checkCircle" size={17} /> {busy ? "Réactivation..." : "Réactiver le compte"}
          </button>
        )}
      </div>

      <SaConfirmDialog
        open={confirmOpen}
        title={`Désactiver le compte ${fullName} ?`}
        meta={`${fullName} • ${user.email}`}
        warning="Ses sessions actives seront fermées jusqu'à la réactivation."
        impacts={[
          { icon: "ban", text: "Le compte ne pourra plus se connecter à Evalio." },
          { icon: "fileText", text: "Les évaluations et relevés restent archivés pour le jury." },
          { icon: "lock", text: "Les données demeurent intactes et chiffrées." },
        ]}
        confirmLabel="Désactiver"
        note="OPÉRATION RÉVERSIBLE À TOUT MOMENT"
        busy={busy}
        onConfirm={() => void setActive(false)}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
