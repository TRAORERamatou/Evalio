"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_MEMBERS,
  fetchTeacherExtra,
  mutateTeacherExtra,
  normalizeMembers,
  type CourseMember,
  type TeacherExtraResult,
} from "../../../../../lib/teacher-extras";
import { DemoNotice, LiveHeader } from "../../../_components/TeacherExtras";

type Filter = "all" | "active" | "pending";

export default function CourseMembersPage() {
  const params = useParams<{ courseId: string }>();
  const [result, setResult] = useState<TeacherExtraResult<CourseMember[]> | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [feedback, setFeedback] = useState("");

  const load = useCallback(() => {
    setResult(null);
    fetchTeacherExtra<CourseMember[]>(
      `/courses/${params.courseId}/members`,
      normalizeMembers,
      () => DEFAULT_MEMBERS.map((member) => ({ ...member })),
    ).then(setResult);
  }, [params.courseId]);

  useEffect(load, [load]);

  const members = result?.value ?? [];
  const pending = members.filter((member) => member.status === "pending").length;
  const active = members.length - pending;
  const visible = members.filter((member) => {
    const matchesFilter = filter === "all" || member.status === filter;
    const term = search.trim().toLocaleLowerCase("fr-FR");
    return matchesFilter && (term === "" || `${member.name} ${member.matricule}`.toLocaleLowerCase("fr-FR").includes(term));
  });

  function apply(change: (current: CourseMember[]) => CourseMember[]) {
    setResult((current) => (current ? { ...current, value: change(current.value) } : current));
  }

  async function validate(id: string) {
    const outcome = await mutateTeacherExtra(
      `/courses/${params.courseId}/members/${id}`,
      { method: "PATCH", body: JSON.stringify({ status: "active" }) },
      () => true,
    );
    apply((current) => current.map((member) => (member.id === id ? { ...member, status: "active", detail: "Actif · Validation enseignant" } : member)));
    setFeedback(outcome.source === "api" ? "Inscription validée auprès de l'API." : "Inscription validée en mode démonstration.");
  }

  function exportCsv() {
    const rows = [
      ["Nom", "Matricule", "Groupe", "Statut"],
      ...members.map((member) => [member.name, member.matricule, member.group, member.status]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${cell}"`).join(";")).join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "membres-du-cours.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section>
      <LiveHeader backHref={`/teachers/courses/${params.courseId}`} />
      <DemoNotice notice={result?.notice ?? ""} />
      {feedback !== "" && <p className="teacher-alert teacher-alert--success" role="status">{feedback}</p>}

      <div className="te-page-heading">
        <span className="teacher-badge teacher-badge--success">Promotion 2026 · {params.courseId}</span>
        <div className="teacher-actions">
          <button className="teacher-button teacher-button--small" type="button" onClick={exportCsv}>Export</button>
          <button className="teacher-button teacher-button--primary teacher-button--small" type="button" onClick={() => setFeedback("Invitation préparée en mode démonstration (serveur d'e-mails non branché).")}>
            Inviter
          </button>
        </div>
      </div>
      <h1 className="teacher-title">Membres du cours</h1>

      <div className="teacher-card teacher-card--compact">
        <div className="teacher-actions">
          <input
            className="teacher-input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher par nom, matricule..."
            aria-label="Rechercher un membre"
          />
          <button className="teacher-button teacher-button--small" type="button" onClick={() => setSearch("")}>Réinitialiser</button>
        </div>
      </div>

      <div className="te-tabs" role="tablist" aria-label="Filtrer les membres">
        <button className={`te-tab ${filter === "all" ? "te-tab--active" : ""}`} type="button" onClick={() => setFilter("all")}>
          Tous <span className="te-count te-count--muted">{members.length}</span>
        </button>
        <button className={`te-tab ${filter === "active" ? "te-tab--active" : ""}`} type="button" onClick={() => setFilter("active")}>
          Actifs <span className="te-count te-count--muted">{active}</span>
        </button>
        <button className={`te-tab ${filter === "pending" ? "te-tab--active" : ""}`} type="button" onClick={() => setFilter("pending")}>
          En attente <span className="te-count">{pending}</span>
        </button>
      </div>

      {result === null && <div className="teacher-state">Chargement des membres...</div>}
      {result !== null && visible.length === 0 && <div className="teacher-card teacher-state">Aucun membre ne correspond à ce filtre.</div>}

      <ul className="teacher-list">
        {visible.map((member) => (
          <li className="teacher-card" key={member.id}>
            <div className="te-appeal__head">
              <span className="te-avatar" aria-hidden="true">{member.initials}</span>
              <div className="te-appeal__identity">
                <span className="te-appeal__name">
                  {member.name}
                  {member.status === "active" && <span className="te-dot" style={{ display: "inline-block", marginLeft: 8 }} />}
                </span>
                <span className="te-appeal__meta">Matricule : {member.matricule} · {member.group}</span>
              </div>
              {member.badge && <span className="teacher-badge teacher-badge--warning">{member.badge}</span>}
            </div>
            <div className="te-toolbar">
              <span className={`teacher-badge ${member.status === "pending" ? "teacher-badge--warning" : "teacher-badge--success"}`}>
                {member.status === "pending" ? "En attente de validation" : member.detail}
              </span>
              {member.average && <strong>{member.average}</strong>}
            </div>
            {member.status === "active" && (
              <div className="teacher-actions" style={{ marginTop: "var(--spacing-12)" }}>
                <span className="te-underline-link">Actions rapides</span>
                <Link className="teacher-button teacher-button--small" href="/teachers/grade-sheets/draft">Voir le relevé</Link>
                <button className="teacher-button teacher-button--small" type="button" onClick={() => setFeedback(`Message préparé pour ${member.name} en mode démonstration.`)}>Contacter</button>
              </div>
            )}
            {member.status === "pending" ? (
              <button className="teacher-button teacher-button--primary te-button-block" type="button" onClick={() => validate(member.id)}>
                Valider l&apos;inscription
              </button>
            ) : (
              <button
                className="teacher-button teacher-button--small te-button-block te-button--danger"
                type="button"
                onClick={() => setFeedback(`Retrait de ${member.name} simulé : confirmation requise avant appel API.`)}
              >
                Retirer du cours
              </button>
            )}
          </li>
        ))}
      </ul>

      <div className="teacher-actions" style={{ marginTop: "var(--spacing-16)" }}>
        <Link className="teacher-button teacher-button--small" href="/teachers/courses/new">Nouveau cours</Link>
        <button className="teacher-button teacher-button--small" type="button" onClick={load}>Actualiser</button>
      </div>
    </section>
  );
}
