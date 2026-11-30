"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  DEMO_STATS,
  demoSchools,
  demoUsers,
  normalizeSchools,
  normalizeUsers,
  type AccountRole,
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

type RoleFilter = "all" | AccountRole;

/** SA-06 — Annuaire global : identités uniquement, jamais de notes ni de relevés. */
export default function SuperAdminUsersPage() {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<RoleFilter>("all");
  const [schoolId, setSchoolId] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  const query = new URLSearchParams();
  if (search.trim() !== "") query.set("search", search.trim());
  if (role !== "all") query.set("role", role);
  if (schoolId !== "all") query.set("schoolId", schoolId);
  const queryString = query.toString();
  const path = `/super/users${queryString !== "" ? `?${queryString}` : ""}`;

  const { data: users, loading, notice, refresh } = useSuperResource(path, normalizeUsers, demoUsers);
  const { data: schools } = useSuperResource("/super/schools", normalizeSchools, demoSchools);

  const visible = useMemo(() => {
    const list = users ?? [];
    const needle = search.trim().toLocaleLowerCase("fr");
    return list.filter((item) => {
      if (role !== "all" && item.role !== role) return false;
      if (schoolId !== "all" && item.schoolId !== schoolId) return false;
      if (needle === "") return true;
      return `${item.firstName} ${item.lastName} ${item.email} ${item.schoolName}`
        .toLocaleLowerCase("fr").includes(needle);
    });
  }, [users, search, role, schoolId]);

  return (
    <div className="sa-page">
      <SaPageHead
        title="Gestion des comptes"
        subtitle={`Annuaire global multi-établissements (${DEMO_STATS.usersTotal} utilisateurs)`}
        action={
          <button type="button" className="sa-icon-button" onClick={() => setShowFilters((value) => !value)} aria-label="Filtres" aria-expanded={showFilters}>
            <SaIcon name="filter" size={18} />
          </button>
        }
      />

      <SaCard className="sa-strict-notice">
        <span className="sa-strict-notice__icon"><SaIcon name="shield" size={19} /></span>
        <div>
          <p>Lecture seule des identités. Aucune note ni relevé d&apos;évaluation accessible.</p>
        </div>
      </SaCard>

      {notice !== "" && <SaNotice>Données de démonstration — {notice}</SaNotice>}

      <div className="sa-search-row">
        <label className="sa-search">
          <SaIcon name="search" size={17} />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="E-mail ou nom..."
            aria-label="Rechercher un compte"
          />
        </label>
        <button type="button" className="sa-icon-button" onClick={() => setShowFilters((value) => !value)} aria-label="Filtres" aria-expanded={showFilters}>
          <SaIcon name="filter" size={18} />
        </button>
      </div>

      {showFilters && (
        <SaCard className="sa-filter-panel">
          <label className="sa-select-label" htmlFor="user-school">Établissement</label>
          <select id="user-school" className="sa-select" value={schoolId} onChange={(event) => setSchoolId(event.target.value)}>
            <option value="all">Tous les établissements</option>
            {(schools ?? []).map((school) => (
              <option key={school.id} value={school.id}>{school.name}</option>
            ))}
          </select>
        </SaCard>
      )}

      <div className="sa-chips sa-chips--scroll" role="group" aria-label="Filtrer par rôle">
        <button type="button" className={`sa-chip ${role === "all" ? "sa-chip--active" : ""}`} onClick={() => setRole("all")}>
          Tous ({DEMO_STATS.usersDirectory})
        </button>
        <button type="button" className={`sa-chip ${role === "student" ? "sa-chip--active" : ""}`} onClick={() => setRole("student")}>
          Étudiants ({DEMO_STATS.studentsDirectory})
        </button>
        <button type="button" className={`sa-chip ${role === "teacher" ? "sa-chip--active" : ""}`} onClick={() => setRole("teacher")}>
          Enseignants ({DEMO_STATS.teachersDirectory})
        </button>
        <button type="button" className={`sa-chip ${role === "admin" ? "sa-chip--active" : ""}`} onClick={() => setRole("admin")}>
          Admins ({DEMO_STATS.admins})
        </button>
      </div>

      {loading ? (
        <SaState kind="loading" title="Chargement des comptes" />
      ) : visible.length === 0 ? (
        <SaState kind="empty" title="Aucun compte" description="Aucun identifiant ne correspond à cette recherche." onRetry={refresh} />
      ) : (
        <div className="sa-user-list">
          {visible.map((user) => (
            <Link className="sa-user-row" href={`/super-admin/users/${user.id}`} key={user.id}>
              <SaAvatar name={`${user.firstName} ${user.lastName}`} size="md" tone={user.isActive ? "primary" : "muted"} />
              <div className="sa-user-row__main">
                <strong>{user.firstName} {user.lastName}</strong>
                <span>{user.roleLabel} • {user.schoolName}</span>
                <span className="sa-user-row__connection"><SaIcon name="clock" size={12} /> Dernière connexion : {user.lastConnection || "—"}</span>
                {!user.isActive && (
                  <span className="sa-user-row__deactivated"><SaIcon name="ban" size={12} /> {user.deactivatedNote || "Compte désactivé"}</span>
                )}
              </div>
              <div className="sa-user-row__side">
                <SaBadge tone={user.isActive ? "success" : "neutral"} dot>{user.isActive ? "Actif" : "Désactivé"}</SaBadge>
                <SaIcon name="chevronRight" size={16} />
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="sa-total-banner">
        <span className="sa-total-banner__icon"><SaIcon name="chart" size={23} /></span>
        <div>
          <span className="sa-eyebrow">STATUT GLOBAL DU PARC</span>
          <strong>{DEMO_STATS.usersTotal} comptes enregistrés</strong>
        </div>
        <div className="sa-total-banner__badges">
          <SaBadge tone="primary">{DEMO_STATS.activeUsers} actifs</SaBadge>
          <SaBadge tone="neutral">{DEMO_STATS.inactiveUsers} désactivés</SaBadge>
        </div>
      </div>
    </div>
  );
}
