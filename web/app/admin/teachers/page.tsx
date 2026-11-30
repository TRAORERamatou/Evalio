"use client";

import Link from "next/link";
import { useState } from "react";
import {
  demoActiveTeachers,
  demoPendingTeachers,
  mutateAdmin,
  normalizeList,
  normalizeTeacher,
  updateAdminState,
  type AdminTeacher,
} from "../../../lib/admin";
import { adminHref, useAdminDemo } from "../_components/shell";
import { useAdminResource } from "../_components/useAdminResource";
import { AdAvatar, AdBadge, AdCard, AdIcon, AdNotice, AdState } from "../_components/ui";

type Filter = "all" | "active" | "pending";

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: "all", label: "Tous" },
  { value: "active", label: "Actifs" },
  { value: "pending", label: "En attente" },
];

/** AD-05 — Enseignants, affectations et invitations en attente. */
export default function AdminTeachersPage() {
  const demo = useAdminDemo();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState("");
  const [assignmentDraft, setAssignmentDraft] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState("");

  const active = useAdminResource("/admin/teachers", normalizeList(normalizeTeacher), demoActiveTeachers);
  const pending = useAdminResource("/admin/invitations", normalizeList(normalizeTeacher), demoPendingTeachers);
  const refresh = () => { active.refresh(); pending.refresh(); };

  const loading = active.loading || pending.loading;
  const notice = [active.notice, pending.notice].filter((item) => item !== "").join(" ");

  const teachers: AdminTeacher[] = [...(active.data ?? []), ...(pending.data ?? [])];
  const actifs = teachers.filter((item) => item.status === "active");
  const enAttente = teachers.filter((item) => item.status === "pending");

  function startEdit(teacher: AdminTeacher) {
    setEditing(teacher.id === editing ? "" : teacher.id);
    setAssignmentDraft(teacher.assignments.join("; "));
    setFeedback("");
  }

  async function saveAssignments(teacher: AdminTeacher) {
    const assignments = assignmentDraft.split(";").map((item) => item.trim()).filter((item) => item !== "");
    setBusy(teacher.id);
    setFeedback("");
    const result = await mutateAdmin<AdminTeacher>(
      `/admin/teachers/${teacher.id}/assignments`,
      { method: "PUT", body: JSON.stringify({ assignments }) },
      () => {
        const updated: AdminTeacher = { ...teacher, assignments };
        updateAdminState((state) => ({
          ...state,
          teachers: state.teachers.map((item) => (item.id === teacher.id ? updated : item)),
        }));
        return updated;
      },
      (raw) => normalizeTeacher(raw),
    );
    setBusy("");
    setEditing("");
    refresh();
    setFeedback(`Affectations de ${teacher.name} enregistrées (${result.source === "api" ? "API" : "mode démonstration"}).`);
  }

  async function resend(teacher: AdminTeacher) {
    setBusy(teacher.id);
    setFeedback("");
    const result = await mutateAdmin<AdminTeacher>(
      "/admin/invitations/resend",
      { method: "POST", body: JSON.stringify({ email: teacher.email }) },
      () => {
        const updated: AdminTeacher = {
          ...teacher,
          invitedAt: "Invitation renvoyée à l'instant",
          expiresInDays: 7,
        };
        updateAdminState((state) => ({
          ...state,
          teachers: state.teachers.map((item) => (item.id === teacher.id ? updated : item)),
        }));
        return updated;
      },
    );
    setBusy("");
    refresh();
    setFeedback(`Invitation renvoyée à ${teacher.email} (${result.source === "api" ? "API" : "mode démonstration"}).`);
  }

  if (loading) {
    return <AdState kind="loading" title="Chargement des enseignants" description="Lecture des comptes actifs et des invitations..." />;
  }

  const term = search.trim().toLocaleLowerCase("fr");
  const visible = teachers.filter((item) => {
    if (filter !== "all" && item.status !== filter) return false;
    return item.name.toLocaleLowerCase("fr").includes(term) ||
      item.email.toLocaleLowerCase("fr").includes(term) ||
      item.subject.toLocaleLowerCase("fr").includes(term);
  });

  return (
    <div className="ad-page">
      <AdCard className="ad-hero ad-hero--compact">
        <div className="ad-hero__top">
          <span className="ad-eyebrow">CORPS ENSEIGNANT</span>
          <AdBadge tone="success" dot>{teachers.length} enseignants</AdBadge>
        </div>
        <h1 className="ad-hero__title">Enseignants</h1>
        <div className="ad-hero__counters">
          <div>
            <strong>{actifs.length}</strong>
            <span>Actifs validés</span>
            <AdIcon name="checkCircle" size={17} />
          </div>
          <div>
            <strong>{enAttente.length}</strong>
            <span>Invitations</span>
            <AdIcon name="clock" size={17} />
          </div>
        </div>
      </AdCard>

      {notice !== "" && <AdNotice>Données de démonstration — {notice}</AdNotice>}
      {feedback !== "" && <AdNotice tone="success">{feedback}</AdNotice>}

      <div className="ad-search">
        <AdIcon name="search" size={17} />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Rechercher un enseignant ou un e-mail..."
          aria-label="Rechercher un enseignant"
        />
      </div>

      <div className="ad-chips" role="group" aria-label="Filtrer les enseignants">
        {FILTERS.map((item) => {
          const count = item.value === "all" ? teachers.length : item.value === "active" ? actifs.length : enAttente.length;
          return (
            <button
              key={item.value}
              type="button"
              className={`ad-chip ${filter === item.value ? "ad-chip--active" : ""}`.trim()}
              onClick={() => setFilter(item.value)}
              aria-pressed={filter === item.value}
            >
              {item.value === "active" && <span className="ad-chip__dot" />}
              {item.value === "pending" && <span className="ad-chip__dot ad-chip__dot--warning" />}
              {item.label} {count}
            </button>
          );
        })}
      </div>

      <div className="ad-stack">
        {visible.map((teacher) => (
          <AdCard className="ad-teacher-card" key={teacher.id}>
            <div className="ad-teacher-card__head">
              <span className="ad-avatar-wrap">
                <AdAvatar name={teacher.name} size="lg" tone={teacher.status === "active" ? "primary" : "muted"} />
                {teacher.status === "active" && <span className="ad-presence-dot" />}
              </span>
              <div className="ad-teacher-card__identity">
                <strong>{teacher.name}</strong>
                <span className="ad-teacher-card__meta">
                  {teacher.status === "active" ? (
                    <>
                      <AdIcon name="book" size={13} /> {teacher.assignments.length} affectation{teacher.assignments.length > 1 ? "s" : ""}
                      <span className="ad-separator">·</span>
                      {teacher.subject || "Enseignant"}
                    </>
                  ) : (
                    <>
                      <AdIcon name="clock" size={13} /> {teacher.invitedAt || "Invitation envoyée"}
                    </>
                  )}
                </span>
                <span className="ad-teacher-card__email"><AdIcon name="mail" size={13} /> {teacher.email}</span>
              </div>
              <AdBadge tone={teacher.status === "active" ? "success" : "neutral"} dot={teacher.status === "active"}>
                {teacher.status === "active" ? "Actif" : "En attente"}
              </AdBadge>
            </div>

            {teacher.status === "active" ? (
              <>
                {editing === teacher.id && (
                  <div className="ad-assignment-editor">
                    <label htmlFor={`assign-${teacher.id}`}>Affectations (séparées par des points-virgules)</label>
                    <textarea
                      id={`assign-${teacher.id}`}
                      className="ad-input"
                      rows={2}
                      value={assignmentDraft}
                      onChange={(event) => setAssignmentDraft(event.target.value)}
                    />
                    <div className="ad-assignment-editor__actions">
                      <button
                        type="button"
                        className="ad-button ad-button--primary ad-button--small"
                        onClick={() => void saveAssignments(teacher)}
                        disabled={busy === teacher.id}
                      >
                        <AdIcon name="check" size={14} /> {busy === teacher.id ? "Enregistrement..." : "Enregistrer"}
                      </button>
                      <button type="button" className="ad-button ad-button--muted ad-button--small" onClick={() => setEditing("")}>
                        Annuler
                      </button>
                    </div>
                  </div>
                )}
                <div className="ad-teacher-card__actions">
                  <span className="ad-teacher-card__last"><AdIcon name="clock" size={13} /> {teacher.lastConnection || "Dernière connexion inconnue"}</span>
                  <button type="button" className="ad-button ad-button--muted ad-button--small" onClick={() => startEdit(teacher)}>
                    <AdIcon name="sliders" size={14} /> Gérer
                  </button>
                </div>
              </>
            ) : (
              <div className="ad-teacher-card__actions">
                <span className="ad-teacher-card__last">
                  <AdIcon name="link" size={13} /> Lien expire dans {teacher.expiresInDays}j
                </span>
                <button
                  type="button"
                  className="ad-button ad-button--success ad-button--small"
                  onClick={() => void resend(teacher)}
                  disabled={busy === teacher.id}
                >
                  <AdIcon name="send" size={14} /> {busy === teacher.id ? "Envoi..." : "Renvoyer"}
                </button>
                <span className="ad-icon-button" aria-hidden="true"><AdIcon name="more" size={16} /></span>
              </div>
            )}
          </AdCard>
        ))}
        {visible.length === 0 && (
          <AdState kind="empty" title="Aucun enseignant trouvé" description="Modifiez la recherche ou le filtre pour afficher les enseignants." />
        )}
      </div>

      <Link className="ad-floating-action" href={adminHref("/admin/teachers/invite", demo)}>
        <AdIcon name="plus" size={18} /> Inviter un enseignant
      </Link>
    </div>
  );
}
