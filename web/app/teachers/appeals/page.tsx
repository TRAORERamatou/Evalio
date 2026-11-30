"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  demoAppeals,
  fetchTeacherExtra,
  formatPoints,
  normalizeAppeals,
  TEACHER_DEMO_COURSE,
  type Appeal,
  type AppealStatus,
} from "../../../lib/teacher-extras";

type Tab = "review" | "treated";

function statusLabel(status: AppealStatus): string {
  if (status === "new") return "Nouvelle";
  if (status === "reviewing") return "En examen";
  if (status === "accepted") return "Acceptée";
  return "Rejetée";
}

function statusClass(status: AppealStatus): string {
  if (status === "new" || status === "accepted") return "teacher-badge--success";
  if (status === "reviewing") return "teacher-badge--warning";
  return "teacher-badge--error";
}

function excerpt(text: string): string {
  return text.length > 110 ? `${text.slice(0, 110)}...` : text;
}

/** Export brut de la liste affichée : utile en démonstration, sans dépendance. */
function exportCsv(items: Appeal[]): void {
  const rows = [
    ["Référence", "Étudiant", "Quiz", "Question", "Note", "Statut", "Reçue"],
    ...items.map((item) => [
      item.ref,
      item.student,
      item.quizLabel,
      item.question,
      `${formatPoints(item.score)}/${formatPoints(item.maxScore)}`,
      statusLabel(item.status),
      item.receivedLabel,
    ]),
  ];
  const csv = rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(";")).join("\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "reclamations-evalio.csv";
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function AppealsPage() {
  const [items, setItems] = useState<Appeal[] | null>(null);
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<Tab>("review");
  const [recentFirst, setRecentFirst] = useState(true);

  const load = useCallback(() => {
    setItems(null);
    setNotice("");
    fetchTeacherExtra("/appeals", normalizeAppeals, demoAppeals).then((result) => {
      setItems(result.value);
      setNotice(result.notice);
    });
  }, []);

  useEffect(load, [load]);

  const review = useMemo(
    () => (items ?? []).filter((item) => item.status === "new" || item.status === "reviewing"),
    [items],
  );
  const treated = useMemo(
    () => (items ?? []).filter((item) => item.status === "accepted" || item.status === "rejected"),
    [items],
  );
  const visible = useMemo(() => {
    const list = tab === "review" ? review : treated;
    return recentFirst ? list : [...list].reverse();
  }, [tab, review, treated, recentFirst]);

  return (
    <section>
      <div className="te-banner">
        <div className="te-banner__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M7 3h10M9 3v5a3 3 0 0 1-2 2.8v1.4h10V10.8A3 3 0 0 1 15 8V3M7 18h10M9 18v-3m6 3v-3" />
            <path d="M12 13v9" />
          </svg>
        </div>
        <div className="te-banner__body">
          <p className="te-banner__title">
            Délai statutaire <span className="te-dot" />
          </p>
          <p className="te-banner__hint">Clôture des contestations dans 3 jours</p>
          <p className="te-banner__note">Limite officielle : 18 déc. · 23h59 (CET)</p>
        </div>
        <span className="te-session-tag" aria-label="Information réglementaire">i</span>
      </div>

      <div className="te-page-heading">
        <div>
          <p className="te-eyebrow">{TEACHER_DEMO_COURSE.id} · {TEACHER_DEMO_COURSE.quizLabel} · Architecture App</p>
          <h1 className="teacher-title">Réclamations</h1>
        </div>
        <button
          className="teacher-button teacher-button--small"
          type="button"
          onClick={() => items !== null && exportCsv(items)}
          disabled={items === null}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v3h16v-3" />
          </svg>
          Export
        </button>
      </div>

      {notice !== "" && (
        <div className="te-demo-notice" role="status">
          <strong>Mode démonstration.</strong>
          <span>{notice}</span>
        </div>
      )}

      {items === null && <div className="teacher-state">Chargement des réclamations...</div>}

      {items !== null && (
        <>
          <div className="te-tabs" role="tablist" aria-label="Filtrer les réclamations">
            <button
              className={`te-tab ${tab === "review" ? "te-tab--active" : ""}`}
              type="button"
              role="tab"
              aria-selected={tab === "review"}
              onClick={() => setTab("review")}
            >
              À examiner <span className="te-count">{review.length}</span>
            </button>
            <button
              className={`te-tab ${tab === "treated" ? "te-tab--active" : ""}`}
              type="button"
              role="tab"
              aria-selected={tab === "treated"}
              onClick={() => setTab("treated")}
            >
              Traitées <span className="te-count te-count--muted">{treated.length}</span>
            </button>
          </div>

          <div className="te-toolbar">
            <p>
              {tab === "review"
                ? `${review.length} dossier(s) en attente d'arbitrage enseignant`
                : `${treated.length} dossier(s) clos avec décision motivée`}
            </p>
            <button className="teacher-button teacher-button--small" type="button" onClick={() => setRecentFirst(!recentFirst)}>
              {recentFirst ? "Plus récentes" : "Plus anciennes"}
            </button>
          </div>

          {visible.length === 0 && (
            <div className="teacher-card teacher-state">
              {tab === "review" ? "Aucune réclamation à examiner." : "Aucune réclamation traitée."}
            </div>
          )}

          {visible.map((item) => (
            <article className="te-appeal" key={item.id}>
              <div className="te-appeal__head">
                <span className="te-avatar" aria-hidden="true">{item.initials}</span>
                <div className="te-appeal__identity">
                  <span className="te-appeal__name">{item.student}</span>
                  <span className="te-appeal__meta">{item.promo} · {item.group}</span>
                </div>
                <span className={`teacher-badge ${statusClass(item.status)}`}>{statusLabel(item.status)}</span>
              </div>

              <div className="te-appeal__score">
                <span>{item.quizLabel}</span>
                <strong>Note : {formatPoints(item.score)} / {formatPoints(item.maxScore)} pts</strong>
              </div>
              <p className="te-appeal__question">{item.question}</p>

              <div className="te-quote">
                <span className="te-quote-label">Argument de l&apos;étudiant</span>
                <p>« {excerpt(item.argument)} »</p>
              </div>

              <div className="te-attachment">
                <span className="te-attachment__name">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M6 3h9l4 4v14H6zM15 3v5h4M9 13h6M9 17h4" />
                  </svg>
                  {item.attachment}
                </span>
                <span className="teacher-meta">{item.receivedLabel}</span>
              </div>

              <Link
                className="teacher-button teacher-button--primary te-button-block"
                href={`/teachers/appeals/${item.id}`}
              >
                {item.status === "reviewing" ? "Continuer l'arbitrage" : "Examiner la réclamation"}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 12h16m-6-6 6 6-6 6" />
                </svg>
              </Link>
            </article>
          ))}

          <div className="te-policy">
            <div>
              <strong>Règlement pédagogique</strong>
              <p>Barème validé par le jury UFR ·Dernière mise à jour : 12 déc.</p>
            </div>
            <Link className="teacher-button teacher-button--small" href="/teachers/gradebook">
              Consulter le barème
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
