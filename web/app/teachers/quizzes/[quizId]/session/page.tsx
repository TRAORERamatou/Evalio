"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { DEFAULT_SESSION, demoResult } from "../../../../../lib/teacher-extras";
import { DemoNotice, LiveHeader } from "../../../_components/TeacherExtras";

const WRITERS = [
  { initials: "SL", name: "Sarah Lindqvist", progress: "Q8 / 12 · 72 % complété", status: "Actif il y a 10s", tone: "success" },
  { initials: "AM", name: "Arthur Meyer", progress: "Q11 / 12 · 90 % complété", status: "En frappe", tone: "warning" },
  { initials: "YD", name: "Yasmine Dahmani", progress: "Q4 / 12 · 30 % complété", status: "Inactif 2 min", tone: "error" },
];

export default function SessionFollowUpPage() {
  const params = useParams<{ quizId: string }>();
  const [copied, setCopied] = useState("");
  const result = demoResult(DEFAULT_SESSION, "Suivi de session simulé : la télémétrie temps réel n'est pas encore exposée par l'API.");
  const session = result.value;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(session.code);
      setCopied("Code d'accès copié.");
    } catch {
      setCopied("Copie indisponible sur ce navigateur.");
    }
  }

  return (
    <section>
      <LiveHeader backHref={`/teachers/quizzes/${params.quizId}/attempts`} />
      <DemoNotice notice={result.notice} />
      {copied !== "" && <p className="teacher-alert teacher-alert--success" role="status">{copied}</p>}

      <div className="te-page-heading">
        <div>
          <p className="te-eyebrow">{session.courseLabel}</p>
          <h1 className="teacher-title">Suivi de session</h1>
        </div>
        <button className="teacher-button teacher-button--small" type="button" onClick={() => window.location.reload()}>
          Actualiser
        </button>
      </div>

      <div className="te-live-panel">
        <div className="te-toolbar">
          <div className="teacher-actions">
            <span className="teacher-badge teacher-badge--success">Publié</span>
            <span className="teacher-badge teacher-badge--warning"><span className="te-dot" /> En direct</span>
          </div>
          <span className="teacher-meta">{session.duration}</span>
        </div>
        <h2 className="teacher-title" style={{ color: "var(--color-dark-on-surface)" }}>{session.quizLabel}</h2>
        <div className="te-toolbar">
          <span className="teacher-meta">Code : {session.code}</span>
          <button className="te-underline-link" type="button" style={{ border: 0, background: "transparent", cursor: "pointer", color: "var(--color-primary)" }} onClick={copyCode}>
            Copier le code
          </button>
        </div>
        <p className="te-banner__note" style={{ color: "var(--color-dark-on-surface)" }}>
          {session.startsAt} – {session.endsAt}
        </p>
        <p className="teacher-meta" style={{ color: "var(--color-primary)", marginTop: "var(--spacing-16)" }}>
          Taux de soumission globale
        </p>
        <div className="te-progress">
          <span className="te-progress__fill" style={{ width: `${(session.submitted / session.total) * 100}%` }} />
        </div>
        <p className="teacher-meta" style={{ color: "var(--color-dark-on-surface)" }}>
          {session.submitted} / {session.total} rendus ({Math.round((session.submitted / session.total) * 100)} %)
        </p>
        <div className="te-stats-grid">
          <div className="te-review-score">
            <small>Remis</small>
            <strong>{session.submitted}<span style={{ fontSize: 12 }}> sur {session.total}</span></strong>
          </div>
          <div className="te-review-score">
            <small>En cours · Connectés</small>
            <strong>{session.inProgress}</strong>
          </div>
          <div className="te-review-score">
            <small>Attente · Non démarrés</small>
            <strong>{session.waiting}</strong>
          </div>
        </div>
      </div>

      <div className="teacher-card">
        <div className="te-appeal__head">
          <span className="te-avatar te-avatar--wide" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M12 3 2 21h20zM12 9v5m0 3h.01" />
            </svg>
          </span>
          <div>
            <strong>{session.incidents} incident de connexion</strong>
            <p className="teacher-meta">{session.incidentLabel}</p>
          </div>
          <Link className="teacher-button teacher-button--small" href={`/teachers/quizzes/${params.quizId}/monitor`}>
            Inspecter
          </Link>
        </div>
      </div>

      <div className="te-toolbar">
        <h2 className="teacher-title" style={{ fontSize: "var(--font-size-body-lg)" }}>En cours de rédaction</h2>
        <span className="teacher-badge teacher-badge--success"><span className="te-dot" /> Flux télémétrique actif</span>
      </div>
      <ul className="teacher-list">
        {WRITERS.map((writer) => (
          <li className="te-participant" key={writer.name}>
            <span className="te-avatar" aria-hidden="true">{writer.initials}</span>
            <div>
              <strong>{writer.name}</strong>
              <span className="te-participant__status">{writer.progress}</span>
            </div>
            <span className={`teacher-badge teacher-badge--${writer.tone}`}>{writer.status}</span>
            <Link className="te-icon-button" href={`/teachers/attempts/attempt-${writer.initials.toLowerCase()}`} aria-label={`Inspecter ${writer.name}`}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="te-section-title">Gestion & Évaluation</h2>
      <div className="teacher-card">
        <Link className="te-final-row" href={`/teachers/quizzes/${params.quizId}/attempts`}>
          <span className="te-avatar" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 4h14v16H5zM9 8h6M9 12h6" /></svg>
          </span>
          <div>
            <strong>Tentatives et correction</strong>
            <span>{session.submitted} copies prêtes à être annotées</span>
          </div>
          <em>{session.submitted}</em>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
        </Link>
        <div className="te-stats-grid">
          <div className="te-stat-card">
            <strong>{session.average.toFixed(1).replace(".", ",")}/20</strong>
            <span>Moyenne estimée · {session.successRate} % de réussite</span>
          </div>
          <div className="te-stat-card">
            <strong>Clôture limitée</strong>
            <span>Action critique : verrouiller l&apos;épreuve</span>
            <Link className="teacher-button teacher-button--small" href={`/teachers/quizzes/${params.quizId}/rules`}>
              Voir les règles
            </Link>
          </div>
        </div>
      </div>

      <button className="teacher-button te-button-block te-button--dark" type="button" onClick={copyCode}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="2" y="2" width="8" height="8" /><rect x="14" y="2" width="8" height="8" />
          <rect x="2" y="14" width="8" height="8" /><path d="M14 14h3v3h-3zM19 19h3v3h-3z" />
        </svg>
        Afficher le code d&apos;accès
      </button>
    </section>
  );
}
