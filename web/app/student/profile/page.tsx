"use client";

/** SH-05 — Profil étudiant : identité, établissement et préférences. */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearSession } from "../../../lib/auth";
import {
  DEMO_PROFILE,
  leaveStudentDemoMode,
  type StudentProfile,
} from "../../../lib/student";
import { useStudentResource } from "../_components/useStudentResource";
import {
  StBadge,
  StCard,
  StIcon,
  StAvatar,
  StNotice,
  StPageHead,
  StState,
} from "../_components/ui";

export default function StudentProfilePage() {
  const router = useRouter();
  const { data, loading, notice } = useStudentResource<StudentProfile>("/me", DEMO_PROFILE);
  const profile = data ?? DEMO_PROFILE;

  function logout() {
    leaveStudentDemoMode();
    clearSession();
    router.push("/login");
  }

  if (loading) return <StState kind="loading" title="Chargement du profil..." />;

  return (
    <>
      <StPageHead title="Profil étudiant" eyebrow="Mon compte" />

      <StNotice tone="info">{notice}</StNotice>

      <StCard className="st-profile-hero">
        <div className="st-profile-hero__avatar">
          <StAvatar name={`${profile.firstName} ${profile.lastName}`} size="xl" />
          <span><StIcon name="check" size={14} /></span>
        </div>
        <h2 className="st-profile-name">{profile.firstName} {profile.lastName}</h2>
        <div className="st-profile-badges">
          <StBadge tone="success" dot>Étudiante</StBadge>
          <StBadge tone="neutral">{profile.cohort}</StBadge>
        </div>
        <div className="st-profile-info">
          <span><StIcon name="book" size={16} /> ANNÉE EN COURS</span>
          <strong>{profile.className}</strong>
          <StBadge tone="primary">{profile.status}</StBadge>
        </div>
      </StCard>

      <StCard>
        <h2 className="st-section-title"><StIcon name="user" size={18} /> Coordonnées</h2>
        <div className="st-profile-row">
          <span className="st-profile-row__label">
            <StIcon name="mail" size={18} />
            <span><small>E-mail institutionnel</small>{profile.email}</span>
          </span>
          <StIcon name="copy" size={17} />
        </div>
        <div className="st-profile-row">
          <span className="st-profile-row__label">
            <StIcon name="key" size={18} />
            <span><small>Matricule étudiant</small>{profile.studentId}</span>
          </span>
          <StIcon name="shield" size={17} />
        </div>
      </StCard>

      <StCard>
        <h2 className="st-section-title"><StIcon name="book" size={18} /> Établissement</h2>
        <div className="st-profile-row">
          <span className="st-profile-row__label">
            <StIcon name="chart" size={18} />
            <span><strong>{profile.school}</strong><small>{profile.schoolDetail}</small></span>
          </span>
          <StIcon name="link" size={17} />
        </div>
      </StCard>

      <div className="st-quick-grid">
        <Link className="st-quick-card" href="/student/profile">
          <StIcon name="list" size={20} />
          <strong>Préférences · Langue : {profile.language}</strong>
        </Link>
        <Link className="st-quick-card" href="/student/profile">
          <StIcon name="shield" size={20} />
          <strong>Paramètres · Accessibilité : {profile.accessibility}</strong>
        </Link>
      </div>

      <StCard>
        <div className="st-profile-row">
          <span className="st-profile-row__label">
            <StIcon name="info" size={18} /> Guide &amp; assistance Evalio
          </span>
          <StIcon name="chevronRight" size={16} />
        </div>
        <div className="st-profile-row">
          <span className="st-profile-row__label">
            <StIcon name="file" size={18} /> Historique d&apos;accès et révisions
          </span>
          <StIcon name="chevronRight" size={16} />
        </div>
      </StCard>

      <div className="st-profile-actions">
        <button type="button" className="st-button st-button--outline st-button--block" onClick={logout}>
          <StIcon name="logout" size={16} /> Se déconnecter
        </button>
        <p className="st-results-footnote">Evalio Académique v2.4 · Session sécurisée</p>
      </div>
    </>
  );
}
