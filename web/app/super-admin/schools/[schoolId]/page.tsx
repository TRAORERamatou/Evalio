"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  demoSchools,
  makeDemoLog,
  mutateSuper,
  normalizeSchools,
  updateDemoState,
  type SuperSchool,
} from "../../../../lib/super-admin";
import { useSuperResource } from "../../_components/useSuperResource";
import { BrandLogo } from "../../../_components/BrandLogo";
import {
  SaAvatar,
  SaBadge,
  SaCard,
  SaConfirmDialog,
  SaIcon,
  SaNotice,
  SaState,
} from "../../_components/ui";

/** SA-04 — Détail d'un établissement, gouvernance et suspension. */
export default function SchoolDetailPage() {
  const params = useParams<{ schoolId: string }>();
  const schoolId = params?.schoolId ?? "";
  const { data: schools, loading, notice, refresh } = useSuperResource(
    "/super/schools",
    normalizeSchools,
    demoSchools,
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [created, setCreated] = useState(false);
  const [localOnly, setLocalOnly] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setCreated(params.get("created") === "1");
    setLocalOnly(params.get("local") === "1");
  }, []);

  const school = schools?.find((item) => item.id === schoolId) ?? null;

  async function suspend() {
    if (school === null) return;
    setBusy(true);
    const result = await mutateSuper<SuperSchool[]>(
      `/super/schools/${encodeURIComponent(school.id)}`,
      { method: "PATCH", body: JSON.stringify({ status: "suspended" }) },
      () => updateDemoState((state) => ({
        ...state,
        schools: state.schools.map((item) =>
          item.id === school.id ? { ...item, status: "suspended" as const } : item,
        ),
        logs: [
          makeDemoLog(
            "Suspension École",
            "SUSPENSION",
            school.name,
            `Accès restreint temporaire • ${school.students} étudiants et ${school.teachers} enseignants déconnectés`,
          ),
          ...state.logs,
        ],
      })).schools,
      (raw) => normalizeSchools(raw),
    );
    setConfirmOpen(false);
    setBusy(false);
    setFeedback(`${school.name} suspendu. ${result.notice}`);
    refresh();
  }

  async function reactivate() {
    if (school === null) return;
    setBusy(true);
    const result = await mutateSuper<SuperSchool[]>(
      `/super/schools/${encodeURIComponent(school.id)}`,
      { method: "PATCH", body: JSON.stringify({ status: "active" }) },
      () => updateDemoState((state) => ({
        ...state,
        schools: state.schools.map((item) =>
          item.id === school.id ? { ...item, status: "active" as const } : item,
        ),
      })).schools,
      (raw) => normalizeSchools(raw),
    );
    setBusy(false);
    setFeedback(`${school.name} réactivé. ${result.notice}`);
    refresh();
  }

  if (loading) return <SaState kind="loading" title="Chargement de l'établissement" />;
  if (school === null) {
    return (
      <div>
        <Link className="sa-back-link" href="/super-admin/schools">
          <SaIcon name="arrowLeft" size={16} /> Retour au parc d&apos;écoles
        </Link>
        <SaState kind="empty" title="Établissement introuvable" description="Cet identifiant ne correspond à aucune école du parc." />
      </div>
    );
  }

  return (
    <div className="sa-page">
      <Link className="sa-back-link" href="/super-admin/schools">
        <SaIcon name="arrowLeft" size={16} /> Retour au parc d&apos;écoles
      </Link>

      {notice !== "" && <SaNotice>Données de démonstration — {notice}</SaNotice>}
      {feedback !== "" && <SaNotice>{feedback}</SaNotice>}
      {created && <SaNotice tone="success">Établissement créé avec succès.</SaNotice>}
      {localOnly && <SaNotice>Création enregistrée localement : les routes /super ne sont pas encore disponibles côté API.</SaNotice>}

      <SaCard className="sa-school-hero">
        <div className="sa-school-hero__head">
          <div>
            <div className="sa-school-hero__titleline">
              <h1>{school.name}</h1>
              <SaBadge tone="success" dot>{school.status === "active" ? "ACTIVE" : "SUSPENDUE"}</SaBadge>
            </div>
            <span className="sa-school-hero__place"><SaIcon name="pin" size={15} /> {school.rne !== "" ? `AC-${school.rne} • ` : ""}{school.city}</span>
          </div>
          <span className="sa-school-hero__mark"><SaIcon name="building" size={24} /></span>
        </div>
        <div className="sa-school-hero__stats">
          <div><strong>{school.teachers}</strong><span>Enseignants</span></div>
          <div><strong>{school.students}</strong><span>Étudiants</span></div>
          <div><strong>{school.courses}</strong><span>Cours</span></div>
        </div>
      </SaCard>

      <SaCard className="sa-admin-card">
        <div className="sa-section-head">
          <h2 className="sa-section-title"><SaIcon name="userCheck" size={18} /> Administrateur référent</h2>
          <SaBadge tone="success" dot>{school.adminLastSeen}</SaBadge>
        </div>
        <div className="sa-admin-card__person">
          <SaAvatar name={school.adminName} size="lg" tone="primary" />
          <div className="sa-admin-card__identity">
            <strong>{school.adminName}</strong>
            <span>{school.adminRole}</span>
            <span>{school.adminEmail}</span>
          </div>
          <BrandLogo variant="checkmark" className="sa-verified-mark" width={20} height={20} />
        </div>
      </SaCard>

      <SaCard className="sa-config-card">
        <div className="sa-section-head">
          <h2 className="sa-section-title"><SaIcon name="sliders" size={18} /> Configuration &amp; Gouvernance</h2>
        </div>
        <div className="sa-config-row">
          <span className={`sa-config-row__icon ${school.sso ? "sa-config-row__icon--success" : ""}`}><SaIcon name="lock" size={17} /></span>
          <div>
            <strong>Authentification SSO</strong>
            <span>{school.sso ? "Fédération active" : "Fédération non configurée"}</span>
          </div>
          <SaBadge tone={school.sso ? "primary" : "neutral"}>{school.sso ? "ACTIF" : "INACTIF"}</SaBadge>
        </div>
        <div className="sa-config-row">
          <span className="sa-config-row__icon"><SaIcon name="sliders" size={17} /></span>
          <div>
            <strong>Barème académique</strong>
            <span>{school.gradingScale}</span>
          </div>
          <SaBadge tone="neutral">CONFORME</SaBadge>
        </div>
      </SaCard>

      <div className="sa-detail-actions">
        <Link className="sa-button sa-button--primary sa-button--wide" href={`/super-admin/admins?schoolId=${encodeURIComponent(school.id)}`}>
          <SaIcon name="userCheck" size={18} /> Inviter un administrateur
        </Link>
        {school.status === "active" ? (
          <button type="button" className="sa-button sa-button--danger-soft sa-button--wide" onClick={() => setConfirmOpen(true)}>
            <SaIcon name="pause" size={17} /> Suspendre l&apos;école
          </button>
        ) : (
          <button type="button" className="sa-button sa-button--muted sa-button--wide" onClick={() => void reactivate()} disabled={busy}>
            <SaIcon name="refresh" size={17} /> {busy ? "Réactivation..." : "Réactiver l'école"}
          </button>
        )}
      </div>

      <SaConfirmDialog
        open={confirmOpen}
        title={`Suspendre le ${school.name} ?`}
        meta={`${school.name} • RNE : ${school.rne} • ${school.city}`}
        warning={`Ses ${school.teachers + school.students} utilisateurs seront déconnectés jusqu'à la réactivation.`}
        impacts={[
          { icon: "fileText", text: `${school.teachers} enseignants perdront l'accès aux bulletins de saisie.` },
          { icon: "users", text: `${school.students} étudiants ne pourront plus consulter leurs relevés.` },
          { icon: "lock", text: "Les données, évaluations et archives demeurent intactes et chiffrées." },
        ]}
        confirmLabel="Suspendre"
        note="OPÉRATION RÉVERSIBLE À TOUT MOMENT"
        busy={busy}
        onConfirm={() => void suspend()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
