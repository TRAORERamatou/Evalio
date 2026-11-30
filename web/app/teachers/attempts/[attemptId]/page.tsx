"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import {
  DEFAULT_ATTEMPT_DETAIL,
  demoResult,
  formatPoints,
} from "../../../../lib/teacher-extras";
import { DemoNotice, LiveHeader } from "../../_components/TeacherExtras";

export default function AttemptDetailPage() {
  const params = useParams<{ attemptId: string }>();
  const [feedback, setFeedback] = useState("");
  const detail = DEFAULT_ATTEMPT_DETAIL;
  const quizId = "devoir-1";
  const result = demoResult(detail, "Détail d'incident injecté pour la démonstration : le journal d'intégrité n'est pas encore exposé par l'API.");

  return (
    <section>
      <LiveHeader backHref={`/teachers/quizzes/${quizId}/attempts`} />
      <DemoNotice notice={result.notice} />

      <p className="te-crumb">Tentative 1 · Devoir surveillé 1 · {params.attemptId}</p>
      <div className="te-page-heading">
        <h1 className="teacher-title">{detail.student}</h1>
        <span className="teacher-badge teacher-badge--error">Exclu</span>
      </div>

      <div className="te-live-panel">
        <div className="te-appeal__head">
          <span className="te-avatar te-avatar--dark" aria-hidden="true">{detail.initials}</span>
          <div className="te-appeal__identity">
            <span className="te-appeal__name" style={{ color: "var(--color-dark-on-surface)" }}>{detail.student}</span>
            <span className="te-appeal__meta" style={{ color: "var(--color-dark-on-surface)", opacity: 0.8 }}>
              Matricule : {detail.matricule} · {detail.group}
            </span>
          </div>
          <span style={{ color: "var(--color-primary)", fontSize: 22, fontWeight: 700 }}>
            {formatPoints(detail.score)}/{formatPoints(detail.maxScore)}
          </span>
        </div>
        <div className="te-version-grid">
          <div><span>Début</span><strong>{detail.startedAt}</strong></div>
          <div><span>Questions</span><strong>{detail.questionsDone} / {detail.questionsTotal}</strong></div>
          <div><span>Sorties</span><strong>{detail.exits} / {detail.maxExits} (Max)</strong></div>
        </div>
        <div className="te-alert-panel" style={{ marginBottom: 0 }}>
          <div className="te-alert-panel__head">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <strong>{detail.note}</strong>
          </div>
        </div>
      </div>

      <div className="teacher-card">
        <div className="te-appeal__head">
          <span className="te-avatar" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M12 3l8 4v5c0 5-3 8-8 9-5-1-8-4-8-9V7zM9 12l2 2 4-4" />
            </svg>
          </span>
          <div>
            <strong>Protocole d&apos;intégrité active</strong>
            <p className="teacher-meta">
              Tolérance autorisée : 10 s max par décohérence. Seuil d&apos;exclusion automatique : 3 sorties d&apos;écran.
            </p>
          </div>
        </div>
      </div>

      <div className="teacher-card">
        <div className="te-toolbar">
          <h2 className="teacher-title" style={{ fontSize: "var(--font-size-body-lg)" }}>Journal des incidents</h2>
          <span className="te-count te-count--muted">{detail.events.length} événements</span>
        </div>
        <ol className="te-timeline">
          {detail.events.map((event) => (
            <li className={`te-incident te-incident--${event.tone}`} key={event.id}>
              <span className="te-incident__dot" aria-hidden="true">
                {event.tone === "critical" ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 8v5m0 4h.01M12 3l9 16H3z" /></svg>
                )}
              </span>
              <div className="te-incident__body">
                <div className="te-toolbar">
                  <strong>{event.label}</strong>
                  <span className={`te-badge-tone te-badge-tone--${event.tone}`}>{event.duration}</span>
                </div>
                <p className="teacher-meta">{event.id.replace("incident-", "Incident ")} · {event.time}</p>
                <p className="teacher-meta">{event.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="teacher-card">
        <h2 className="teacher-title" style={{ fontSize: "var(--font-size-body-lg)" }}>Action & Dérogation enseignant</h2>
        <div className="te-quote">
          <span className="te-quote-label">Déclaration signalée par l&apos;étudiant (09:25)</span>
          <p>« {detail.declaration} »</p>
        </div>
        {feedback !== "" && <p className="teacher-alert teacher-alert--success" role="status">{feedback}</p>}
        <Link className="teacher-button teacher-button--primary te-button-block" href={`/teachers/quizzes/${quizId}/grants`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" />
          </svg>
          Accorder une tentative
        </Link>
        <button className="teacher-button te-button-block" type="button" onClick={() => setFeedback("Exclusion maintenue en mode démonstration.")}>
          Maintenir l&apos;exclusion
        </button>
      </div>

      <div className="te-toolbar" style={{ marginTop: "var(--spacing-16)" }}>
        <span className="teacher-meta">Supervision par IA Evalio v3.4</span>
        <span className="teacher-meta">Horodatage certifié UTC+1</span>
      </div>
    </section>
  );
}
