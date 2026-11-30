"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  demoClasses,
  demoCohorts,
  demoProgrammes,
  normalizeClass,
  normalizeCohort,
  normalizeList,
  normalizeProgramme,
} from "../../../lib/admin";
import { adminHref, useAdminDemo } from "../_components/shell";
import { useAdminResource } from "../_components/useAdminResource";
import { AdAvatar, AdBadge, AdCard, AdIcon, AdNotice, AdPageHead, AdState } from "../_components/ui";

type Tab = "programmes" | "cohorts" | "classes";

const TABS: Array<{ value: Tab; label: string }> = [
  { value: "programmes", label: "Programmes" },
  { value: "cohorts", label: "Cohortes" },
  { value: "classes", label: "Classes" },
];

/** AD-02 — Structure pédagogique : programmes, cohortes et classes. */
export default function AdminStructurePage() {
  const demo = useAdminDemo();
  const [tab, setTab] = useState<Tab>("classes");
  const [search, setSearch] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [created, setCreated] = useState(false);

  const programmes = useAdminResource("/admin/programmes", normalizeList(normalizeProgramme), demoProgrammes);
  const cohorts = useAdminResource("/admin/cohorts", normalizeList(normalizeCohort), demoCohorts);
  const classes = useAdminResource("/admin/classes", normalizeList(normalizeClass), demoClasses);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("tab");
    if (requested === "programmes" || requested === "cohorts" || requested === "classes") setTab(requested);
    setCreated(params.get("created") === "1");
  }, []);

  const loading = programmes.loading || cohorts.loading || classes.loading;
  const notice = [programmes.notice, cohorts.notice, classes.notice].filter((item) => item !== "").join(" ");

  if (loading) {
    return <AdState kind="loading" title="Chargement de la structure" description="Lecture des programmes, cohortes et classes..." />;
  }

  const term = search.trim().toLocaleLowerCase("fr");
  const matches = (value: string) => value.toLocaleLowerCase("fr").includes(term);

  return (
    <div className="ad-page">
      <AdPageHead
        title="Structure"
        subtitle="Programmes, cohortes et classes du Lycée Demo."
        badge={<AdBadge tone="success">{classes.data?.length ?? 0} classes</AdBadge>}
        action={
          <Link className="ad-button ad-button--primary ad-button--small" href={adminHref("/admin/classes/new", demo)}>
            <AdIcon name="plus" size={15} /> Nouvelle classe
          </Link>
        }
      />

      {notice !== "" && <AdNotice>Données de démonstration — {notice}</AdNotice>}
      {created && <AdNotice tone="success">La classe a été enregistrée et ajoutée à la structure.</AdNotice>}

      <div className="ad-search">
        <AdIcon name="search" size={17} />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Rechercher un programme, une cohorte ou une classe..."
          aria-label="Rechercher dans la structure"
        />
      </div>

      <div className="ad-chips" role="group" aria-label="Catégorie de la structure">
        {TABS.map((item) => (
          <button
            key={item.value}
            type="button"
            className={`ad-chip ${tab === item.value ? "ad-chip--active" : ""}`.trim()}
            onClick={() => setTab(item.value)}
            aria-pressed={tab === item.value}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "classes" && (
        <div className="ad-stack">
          {(classes.data ?? [])
            .filter((item) => matches(item.name) || matches(item.programme) || matches(item.cohort))
            .map((item) => (
              <AdCard className="ad-list-card" key={item.id}>
                <button
                  type="button"
                  className="ad-list-card__main"
                  onClick={() => setSelectedClass(selectedClass === item.id ? "" : item.id)}
                  aria-expanded={selectedClass === item.id}
                >
                  <AdAvatar name={item.name} size="md" />
                  <span className="ad-list-card__body">
                    <strong>{item.name}</strong>
                    <span className="ad-list-card__meta">
                      <AdBadge tone="success">{item.programme}</AdBadge>
                      <span>Promo {item.cohort}</span>
                      <span>{item.students} étudiants</span>
                    </span>
                  </span>
                  <AdIcon name="chevronRight" size={17} />
                </button>
                {selectedClass === item.id && (
                  <div className="ad-list-card__detail">
                    <p><strong>Enseignant référent :</strong> {item.mainTeacher || "À désigner"}</p>
                    <p><strong>Filière :</strong> {item.programme || "—"} — <strong>Promotion :</strong> {item.cohort || "—"}</p>
                  </div>
                )}
              </AdCard>
            ))}
          {(classes.data ?? []).length === 0 && (
            <AdState kind="empty" title="Aucune classe" description="Créez une première classe pour organiser la structure." />
          )}
        </div>
      )}

      {tab === "programmes" && (
        <div className="ad-stack">
          {(programmes.data ?? [])
            .filter((item) => matches(item.name) || matches(item.code))
            .map((item) => (
              <AdCard className="ad-list-card" key={item.id}>
                <div className="ad-list-card__main">
                  <AdAvatar name={item.name} size="md" />
                  <span className="ad-list-card__body">
                    <strong>{item.name}</strong>
                    <span className="ad-list-card__meta">
                      <AdBadge tone="primary">{item.code}</AdBadge>
                      <span>{item.classes} classes</span>
                      <span>{item.students} étudiants</span>
                    </span>
                  </span>
                </div>
              </AdCard>
            ))}
        </div>
      )}

      {tab === "cohorts" && (
        <div className="ad-stack">
          {(cohorts.data ?? [])
            .filter((item) => matches(item.name) || matches(item.year))
            .map((item) => (
              <AdCard className="ad-list-card" key={item.id}>
                <div className="ad-list-card__main">
                  <AdAvatar name={item.name} size="md" tone="muted" />
                  <span className="ad-list-card__body">
                    <strong>{item.name}</strong>
                    <span className="ad-list-card__meta">
                      <AdBadge tone="neutral">{item.year}</AdBadge>
                      <span>{item.classes} classes</span>
                      <span>{item.students} étudiants</span>
                    </span>
                  </span>
                </div>
              </AdCard>
            ))}
        </div>
      )}

      <Link className="ad-floating-action" href={adminHref("/admin/classes/new", demo)}>
        <AdIcon name="plus" size={18} /> Nouvelle classe
      </Link>
    </div>
  );
}
