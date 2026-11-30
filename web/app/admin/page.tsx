"use client";

import Link from "next/link";
import { demoStats, demoSheets, normalizeSheets } from "../../lib/admin";
import { adminHref, useAdminDemo } from "./_components/shell";
import { useAdminResource } from "./_components/useAdminResource";
import { AdBadge, AdCard, AdHero, AdIcon, AdNotice, AdState, type AdIconName } from "./_components/ui";

interface QuickAction {
  href: string;
  label: string;
  detail: string;
  icon: AdIconName;
}

/** AD-01 — Vue d'ensemble de l'établissement (compteurs et accès rapides). */
export default function AdminOverviewPage() {
  const demo = useAdminDemo();
  const { data: sheets, loading, notice } = useAdminResource(
    "/admin/grade-sheets",
    normalizeSheets,
    demoSheets,
  );

  if (loading || sheets === null) {
    return <AdState kind="loading" title="Chargement du tableau de bord" description="Lecture des relevés et des compteurs de l'établissement..." />;
  }

  const stats = demoStats();
  const counters: Array<{ value: string | number; label: string; icon: AdIconName; badge?: string; tone?: "success" | "warning" | "neutral" }> = [
    { value: stats.teachers, label: "Enseignants actifs", icon: "users", badge: "Validés", tone: "success" },
    { value: stats.classes, label: "Classes", icon: "group", badge: "Organisées" },
    { value: stats.students, label: "Étudiants", icon: "school", badge: "Inscrits" },
    { value: stats.invitations, label: "Invitations", icon: "mail", badge: "En attente", tone: "warning" },
    { value: sheets.filter((item) => item.status === "new").length, label: "Nouveaux relevés", icon: "fileText", badge: "À vérifier", tone: "success" },
    { value: `${stats.collectionRate}%`, label: "Taux de collecte", icon: "chart", badge: stats.cohort },
  ];

  const quickActions: QuickAction[] = [
    { href: "/admin/structure", label: "Structure", detail: "Programmes, cohortes et classes", icon: "structure" },
    { href: "/admin/teachers", label: "Enseignants", detail: "Affectations et invitations", icon: "users" },
    { href: "/admin/grading-scale", label: "Barème", detail: "Seuils et mentions officielles", icon: "sliders" },
    { href: "/admin/grade-sheets", label: "Relevés reçus", detail: "Versions transmises par les enseignants", icon: "fileText" },
  ];

  return (
    <div className="ad-page">
      <AdHero
        eyebrow="ÉTABLISSEMENT"
        title={stats.school}
        subtitle="Pilotage académique du Lycée Demo — périmètre limité à votre établissement."
        badge={<AdBadge tone="primary">Admin</AdBadge>}
        icon="school"
      />

      {notice !== "" && <AdNotice>Données de démonstration — {notice}</AdNotice>}

      <div className="ad-stat-grid">
        {counters.map((item) => (
          <AdCard className="ad-stat-tile" key={item.label}>
            <div className="ad-stat-tile__head">
              <span className="ad-stat-tile__icon"><AdIcon name={item.icon} size={21} /></span>
              <AdBadge tone={item.tone ?? "neutral"}>{item.badge}</AdBadge>
            </div>
            <strong className="ad-stat-tile__value">{item.value}</strong>
            <span className="ad-stat-tile__label">{item.label}</span>
          </AdCard>
        ))}
      </div>

      <AdCard className="ad-section-card">
        <div className="ad-section-head">
          <div className="ad-section-head__main">
            <span className="ad-eyebrow">ACCÈS RAPIDES</span>
            <h2 className="ad-section-title">Gestion quotidienne</h2>
          </div>
        </div>
        <div className="ad-quick-grid">
          {quickActions.map((item) => (
            <Link className="ad-quick-card" href={adminHref(item.href, demo)} key={item.href}>
              <span className="ad-quick-card__icon"><AdIcon name={item.icon} size={20} /></span>
              <span className="ad-quick-card__body">
                <strong>{item.label}</strong>
                <small>{item.detail}</small>
              </span>
              <AdIcon name="chevronRight" size={17} />
            </Link>
          ))}
        </div>
      </AdCard>

      <AdCard className="ad-info-card">
        <span className="ad-info-card__icon"><AdIcon name="lock" size={19} /></span>
        <div>
          <strong>Périmètre établissement</strong>
          <p>Les relevés et affectations affichés ici concernent uniquement le Lycée Demo. Aucune donnée individuelle d&apos;un autre établissement n&apos;est accessible.</p>
        </div>
      </AdCard>
    </div>
  );
}
