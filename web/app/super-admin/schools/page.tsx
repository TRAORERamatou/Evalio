"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  demoSchools,
  mutateSuper,
  normalizeSchools,
  updateDemoState,
  type SchoolStatus,
  type SchoolType,
  type SuperSchool,
} from "../../../lib/super-admin";
import { useSuperResource } from "../_components/useSuperResource";
import {
  SaAvatar,
  SaBadge,
  SaCard,
  SaIcon,
  SaNotice,
  SaPageHead,
  SaState,
} from "../_components/ui";

type StatusFilter = "all" | SchoolStatus;

/** SA-02 — Liste des établissements et filtres (création sur /schools/new). */
export default function SuperAdminSchoolsPage() {
  const { data: schools, loading, notice, refresh } = useSuperResource(
    "/super/schools",
    normalizeSchools,
    demoSchools,
  );
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [type, setType] = useState<SchoolType | "all">("all");
  const [showFilters, setShowFilters] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [feedback, setFeedback] = useState("");

  const list = schools ?? [];
  const activeCount = list.filter((item) => item.status === "active").length;
  const suspendedCount = list.filter((item) => item.status === "suspended").length;

  const visible = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase("fr");
    return list.filter((item) => {
      if (status !== "all" && item.status !== status) return false;
      if (type !== "all" && item.type !== type) return false;
      if (needle === "") return true;
      return `${item.name} ${item.rne} ${item.city} ${item.adminName}`.toLocaleLowerCase("fr").includes(needle);
    });
  }, [list, search, status, type]);

  async function reactivate(school: SuperSchool) {
    setBusyId(school.id);
    setFeedback("");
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
    setFeedback(`${school.name} réactivé. ${result.notice}`);
    setBusyId("");
    refresh();
  }

  return (
    <div className="sa-page">
      <SaPageHead
        title="Parc Établissements"
        subtitle="Vue globale & supervision multi-campus"
        badge={<SaBadge tone="primary">{list.length} Écoles</SaBadge>}
        action={
          <button
            type="button"
            className="sa-icon-button"
            onClick={() => setShowFilters((value) => !value)}
            aria-label="Afficher les filtres"
            aria-expanded={showFilters}
          >
            <SaIcon name="filter" size={18} />
          </button>
        }
      />

      {notice !== "" && <SaNotice>Données de démonstration — {notice}</SaNotice>}
      {feedback !== "" && <SaNotice>{feedback}</SaNotice>}

      <div className="sa-search-row">
        <label className="sa-search">
          <SaIcon name="search" size={17} />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher une école, un code RNE..."
            aria-label="Rechercher une école"
          />
        </label>
        <button
          type="button"
          className="sa-icon-button"
          onClick={() => setShowFilters((value) => !value)}
          aria-label="Filtres"
          aria-expanded={showFilters}
        >
          <SaIcon name="filter" size={18} />
        </button>
      </div>

      {showFilters && (
        <SaCard className="sa-filter-panel">
          <label className="sa-select-label" htmlFor="school-type">Type d&apos;établissement</label>
          <select
            id="school-type"
            className="sa-select"
            value={type}
            onChange={(event) => setType(event.target.value as SchoolType | "all")}
          >
            <option value="all">Tous les types</option>
            <option value="collège">Collège</option>
            <option value="lycée">Lycée</option>
            <option value="supérieur">Supérieur</option>
          </select>
        </SaCard>
      )}

      <div className="sa-chips" role="group" aria-label="Filtrer par statut">
        <button type="button" className={`sa-chip ${status === "all" ? "sa-chip--active" : ""}`} onClick={() => setStatus("all")}>
          Toutes ({list.length})
        </button>
        <button type="button" className={`sa-chip ${status === "active" ? "sa-chip--active" : ""}`} onClick={() => setStatus("active")}>
          <span className="sa-chip__dot sa-chip__dot--success" /> Actives ({activeCount})
        </button>
        <button type="button" className={`sa-chip ${status === "suspended" ? "sa-chip--active" : ""}`} onClick={() => setStatus("suspended")}>
          <span className="sa-chip__dot sa-chip__dot--error" /> Suspendues ({suspendedCount})
        </button>
      </div>

      {loading ? (
        <SaState kind="loading" title="Chargement du parc d'établissements" />
      ) : visible.length === 0 ? (
        <SaState kind="empty" title="Aucun établissement" description="Modifiez la recherche ou les filtres pour élargir le parc." />
      ) : (
        <div className="sa-school-list">
          {visible.map((school) => (
            <SaCard className="sa-school-card" key={school.id}>
              <div className="sa-school-card__head">
                <SaAvatar name={school.name} size="md" tone={school.status === "active" ? "primary" : "error"} />
                <div className="sa-school-card__identity">
                  <Link className="sa-school-card__name" href={`/super-admin/schools/${school.id}`}>{school.name}</Link>
                  <span className="sa-school-card__meta">RNE : {school.rne} • {school.city}</span>
                </div>
                <SaBadge tone={school.status === "active" ? "success" : "error"} dot>
                  {school.status === "active" ? "Active" : "Suspendue"}
                </SaBadge>
              </div>

              {school.status === "suspended" && (
                <p className="sa-inline-alert sa-inline-alert--error">
                  <SaIcon name="lock" size={14} /> Accès temporairement restreint
                </p>
              )}

              <div className="sa-school-card__stats">
                <div><strong>{school.teachers}</strong><span>Enseignants</span></div>
                <div><strong>{school.students}</strong><span>Étudiants</span></div>
                <div><strong>{school.courses}</strong><span>Cours</span></div>
              </div>

              <div className="sa-school-card__foot">
                <span>
                  <SaIcon name="userCheck" size={15} /> Admin : {school.adminName}
                </span>
                {school.status === "suspended" ? (
                  <button
                    type="button"
                    className="sa-button sa-button--dark sa-button--small"
                    onClick={() => void reactivate(school)}
                    disabled={busyId === school.id}
                  >
                    <SaIcon name="lock" size={14} /> {busyId === school.id ? "Réactivation..." : "Réactiver"}
                  </button>
                ) : (
                  <Link className="sa-round-link" href={`/super-admin/schools/${school.id}`} aria-label={`Voir ${school.name}`}>
                    <SaIcon name="chevronRight" size={16} />
                  </Link>
                )}
              </div>
            </SaCard>
          ))}
        </div>
      )}

      <div className="sa-floating-action">
        <Link className="sa-button sa-button--primary" href="/super-admin/schools/new">
          <SaIcon name="plus" size={17} /> Ajouter une école
        </Link>
      </div>
    </div>
  );
}
