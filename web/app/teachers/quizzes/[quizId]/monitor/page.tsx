"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import {
  DEFAULT_MONITOR,
  demoResult,
  type MonitoredStatus,
} from "../../../../../lib/teacher-extras";
import { DemoNotice, LiveHeader } from "../../../_components/TeacherExtras";

export default function AttemptMonitoringPage() {
  const params = useParams<{ quizId: string }>();
  const [tab, setTab] = useState<"all" | MonitoredStatus>("all");
  const result = demoResult(DEFAULT_MONITOR, "Supervision simulée : le flux de télémétrie des tentatives n'est pas encore branché à l'API.");
  const monitor = result.value;
  const visible = monitor.attempts.filter((attempt) => tab === "all" || attempt.status === tab);

  return (
    <section>
      <LiveHeader backHref={`/teachers/quizzes/${params.quizId}/attempts`} />
      <DemoNotice notice={result.notice} />

      <div className="te-page-heading">
        <div>
          <p className="te-eyebrow">{monitor.courseLabel}</p>
          <h1 className="teacher-title">Tentatives en direct</h1>
        </div>
        <button className="teacher-button teacher-button--small" type="button" onClick={() => window.location.reload()}>
          Actualiser
        </button>
      </div>

      <div className="te-tabs" role="tablist" aria-label="Filtrer les tentatives">
        <button className={`te-tab ${tab === "active" ? "te-tab--active" : ""}`} type="button" onClick={() => setTab("active")}>
          En cours <span className="te-count">{monitor.activeCount}</span>
        </button>
        <button className={`te-tab ${tab === "submitted" ? "te-tab--active" : ""}`} type="button" onClick={() => setTab("submitted")}>
          Remises <span className="te-count te-count--muted">{monitor.submittedCount}</span>
        </button>
        <button className={`te-tab ${tab === "excluded" ? "te-tab--active" : ""}`} type="button" onClick={() => setTab("excluded")}>
          Exclues <span className="te-count te-count--muted">{monitor.excludedCount}</span>
        </button>
      </div>

      <div className="teacher-card">
        <div className="te-appeal__head">
          <span className="te-avatar" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M12 3l8 4v5c0 5-3 8-8 9-5-1-8-4-8-9V7zM9 12l2 2 4-4" />
            </svg>
          </span>
          <div>
            <strong>Tolérance réseau active</strong>
            <p className="teacher-meta">
              Une coupure peut provenir de l&apos;infrastructure locale. Consultez toujours le journal des
              micro-déconnexions avant toute décision disciplinaire.
            </p>
          </div>
        </div>
      </div>

      <div className="te-stats-grid">
        <div className="te-stat-card">
          <strong>{monitor.integrity} %</strong>
          <span>Intégrité de promo · Stable</span>
          <div className="te-progress"><span className="te-progress__fill" style={{ width: `${monitor.integrity}%` }} /></div>
        </div>
        <div className="te-stat-card">
          <strong>{monitor.alerts} seuil proche</strong>
          <span>Alertes critiques (2/3)</span>
          <p className="teacher-badge teacher-badge--error">Surveillance accrue</p>
        </div>
      </div>

      {tab === "all" && (
        <div className="te-toolbar">
          <span className="teacher-badge teacher-badge--success"><span className="te-dot" /> Session active</span>
          <span className="te-underline-link">Flux temps réel</span>
        </div>
      )}

      <ul className="teacher-list">
        {visible.map((attempt) => (
          <li className={`teacher-card ${attempt.status === "excluded" ? "te-card--alert" : ""}`} key={attempt.id}>
            <div className="te-appeal__head">
              <span className={`te-avatar ${attempt.status === "excluded" ? "te-avatar--wide" : ""}`} aria-hidden="true">
                {attempt.initials}
              </span>
              <div className="te-appeal__identity">
                <span className="te-appeal__name">{attempt.student}</span>
                <span className="te-appeal__meta">Matricule {attempt.matricule}</span>
              </div>
              <span className={`teacher-badge ${
                attempt.status === "excluded" ? "teacher-badge--error"
                  : attempt.status === "submitted" ? "teacher-badge" : "teacher-badge--success"
              }`}>
                {attempt.note ?? (attempt.status === "active" ? "En ligne" : "Remise")}
              </span>
            </div>
            <p className="teacher-meta">{attempt.progressLabel}</p>
            <div className="te-progress">
              <span
                className="te-progress__fill"
                style={{
                  width: `${attempt.progress}%`,
                  background: attempt.status === "excluded" ? "var(--color-error)" : "var(--color-primary)",
                }}
              />
            </div>
            <div className="te-toolbar">
              <span className="teacher-meta"><span className="te-dot" /> {attempt.signal}</span>
              <Link className="teacher-button teacher-button--small teacher-button--primary" href={`/teachers/attempts/${attempt.id}`}>
                Inspecter
              </Link>
            </div>
          </li>
        ))}
      </ul>

      <div className="teacher-actions" style={{ marginTop: "var(--spacing-16)" }}>
        <button className="teacher-button teacher-button--primary" type="button" onClick={() => window.location.reload()}>
          Actualiser la surveillance
        </button>
        <Link className="teacher-button" href={`/teachers/quizzes/${params.quizId}/session`}>
          Suivi de session
        </Link>
      </div>
    </section>
  );
}
