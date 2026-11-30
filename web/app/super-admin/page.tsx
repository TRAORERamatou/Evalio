"use client";

import Link from "next/link";
import { DEMO_STATS, normalizeStats } from "../../lib/super-admin";
import { useSuperResource } from "./_components/useSuperResource";
import { SaBadge, SaCard, SaIcon, SaNotice, SaState } from "./_components/ui";

/** SA-01 — Vue d'ensemble du parc (compteurs agrégés, aucun résultat individuel). */
export default function SuperAdminPlatformPage() {
  const { data: stats, loading, notice } = useSuperResource(
    "/super/stats",
    normalizeStats,
    () => DEMO_STATS,
  );

  if (loading || stats === null) {
    return <SaState kind="loading" title="Chargement de la console plateforme" description="Lecture des compteurs agrégés..." />;
  }

  return (
    <div className="sa-page sa-page--platform">
      <SaCard className="sa-hero" id="systeme">
        <div className="sa-hero__top">
          <span className="sa-eyebrow">SUPERVISION GLOBALE</span>
          <SaBadge tone="success" dot>Super Admin En direct</SaBadge>
        </div>
        <h1 className="sa-hero__title">Console Plateforme</h1>
        <p className="sa-hero__subtitle">Vue d&apos;ensemble de l&apos;infrastructure multi-campus Evalio.</p>
        <span className="sa-hero__mark"><SaIcon name="shield" size={40} /></span>
      </SaCard>

      {notice !== "" && <SaNotice>Données de démonstration — {notice}</SaNotice>}

      <SaCard className="sa-strict-notice">
        <span className="sa-strict-notice__icon"><SaIcon name="shield" size={19} /></span>
        <div>
          <div className="sa-strict-notice__head">
            <strong>Comptes agrégés</strong>
            <SaBadge tone="neutral">Strict</SaBadge>
          </div>
          <p>Aucune note ni donnée d&apos;évaluation individuelle affichée.</p>
        </div>
      </SaCard>

      <div className="sa-stat-grid">
        <SaCard className="sa-stat-tile">
          <div className="sa-stat-tile__head">
            <span className="sa-stat-tile__icon sa-stat-tile__icon--soft"><SaIcon name="bank" size={21} /></span>
            <SaBadge tone="success">{stats.schoolsDelta}</SaBadge>
          </div>
          <strong className="sa-stat-tile__value">{stats.schools}</strong>
          <span className="sa-stat-tile__label">Écoles partenaires</span>
        </SaCard>

        <SaCard className="sa-stat-tile">
          <div className="sa-stat-tile__head">
            <span className="sa-stat-tile__icon sa-stat-tile__icon--lime"><SaIcon name="users" size={21} /></span>
            <SaBadge tone="success" dot>Actifs</SaBadge>
          </div>
          <strong className="sa-stat-tile__value">{stats.activeUsers}</strong>
          <span className="sa-stat-tile__label">Utilisateurs</span>
          <span className="sa-stat-tile__meta">{stats.admins} Adm • {stats.teachers} Profs • {stats.students} Étud.</span>
        </SaCard>

        <SaCard className="sa-stat-tile">
          <div className="sa-stat-tile__head">
            <span className="sa-stat-tile__icon sa-stat-tile__icon--muted"><SaIcon name="fileText" size={21} /></span>
            <SaBadge tone="neutral"><SaIcon name="bolt" size={12} /></SaBadge>
          </div>
          <strong className="sa-stat-tile__value">{stats.courses}</strong>
          <span className="sa-stat-tile__label">Cours actifs</span>
        </SaCard>

        <SaCard className="sa-stat-tile">
          <div className="sa-stat-tile__head">
            <span className="sa-stat-tile__icon sa-stat-tile__icon--soft"><SaIcon name="chart" size={21} /></span>
            <SaBadge tone="neutral"><SaIcon name="arrowRight" size={12} /> {stats.sessionsTrend}</SaBadge>
          </div>
          <strong className="sa-stat-tile__value">{stats.sessionsPerWeek}</strong>
          <span className="sa-stat-tile__label">Sessions / sem.</span>
        </SaCard>
      </div>

      <SaCard className="sa-health-card">
        <div className="sa-health-card__head">
          <h2><span className="sa-health-dot" /> Statut des instances</h2>
          <SaBadge tone="primary">{stats.status}</SaBadge>
        </div>
        <div className="sa-health-card__metrics">
          <div>
            <span className="sa-eyebrow">DISPONIBILITÉ</span>
            <strong>{stats.availability}</strong>
          </div>
          <div>
            <span className="sa-eyebrow">LATENCE MÉDIANE</span>
            <strong>{stats.latencyMs} ms</strong>
          </div>
        </div>
        <div className="sa-health-card__compliance">
          <SaIcon name="lock" size={17} />
          <div>
            <strong>{stats.compliance}</strong>
            <p>Chiffrement AES-256 de bout en bout, isolation multi-locataire strict par établissement scolaire.</p>
          </div>
        </div>
      </SaCard>

      <div className="sa-quick-actions">
        <Link className="sa-button sa-button--primary sa-button--wide" href="/super-admin/schools">
          <SaIcon name="sliders" size={18} /> Gérer les écoles
        </Link>
        <Link className="sa-button sa-button--muted sa-button--wide" href="/super-admin/audit">
          <SaIcon name="fileText" size={18} /> Journal d&apos;audit global
        </Link>
      </div>
    </div>
  );
}
