"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { demoResult, mutateTeacherExtra } from "../../../../../lib/teacher-extras";
import { DemoNotice, LiveHeader } from "../../../_components/TeacherExtras";

export default function EditQuizPage() {
  const params = useParams<{ quizId: string }>();
  const [title, setTitle] = useState("Devoir 1");
  const [subtitle, setSubtitle] = useState("Composants d'interface UI & Navigation");
  const [opensAt, setOpensAt] = useState("2026-12-10T09:00");
  const [closesAt, setClosesAt] = useState("2026-12-10T11:00");
  const [duration, setDuration] = useState(30);
  const [attempts, setAttempts] = useState(1);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const result = demoResult(null, "Éditeur de démonstration : les métadonnées du quiz ne sont pas encore relues depuis l'API.");

  async function save() {
    if (saving) return;
    setSaving(true);
    setFeedback("");
    try {
      const outcome = await mutateTeacherExtra(
        `/quizzes/${params.quizId}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            title,
            description: subtitle,
            opensAt: new Date(opensAt).toISOString(),
            closesAt: new Date(closesAt).toISOString(),
            durationMinutes: duration,
            maxAttempts: attempts,
          }),
        },
        () => true,
      );
      setFeedback(outcome.source === "api" ? "Modifications enregistrées auprès de l'API." : "Modifications enregistrées en mode démonstration.");
    } catch (caught) {
      setFeedback(caught instanceof Error ? caught.message : "Erreur inattendue.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <LiveHeader backHref={`/teachers/quizzes/${params.quizId}/attempts`} />
      <DemoNotice notice={result.notice} />
      {feedback !== "" && <p className="teacher-alert teacher-alert--success" role="status">{feedback}</p>}

      <div className="te-page-heading">
        <span className="teacher-badge">Développement mobile · MD301</span>
        <span className="teacher-badge teacher-badge--success">Publié · Ferme à 11h00</span>
      </div>
      <h1 className="teacher-title">Éditeur de quiz</h1>

      <div className="te-live-panel">
        <div className="te-toolbar">
          <span className="teacher-badge teacher-badge--success">Évaluation sommative</span>
          <span className="teacher-meta" style={{ color: "var(--color-dark-on-surface)" }}>Synchronisé au cloud</span>
        </div>
        <p className="te-quote-label" style={{ color: "var(--color-dark-on-surface)", opacity: 0.8 }}>Titre de l&apos;évaluation</p>
        <input
          className="teacher-input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-label="Titre de l'évaluation"
          style={{ marginTop: "var(--spacing-8)" }}
        />
        <p className="te-banner__note" style={{ color: "var(--color-dark-on-surface)", marginTop: "var(--spacing-12)" }}>{subtitle}</p>
        <div className="te-toolbar" style={{ marginTop: "var(--spacing-12)" }}>
          <span className="teacher-meta" style={{ color: "var(--color-dark-on-surface)" }}>ID : DEV-MD301-2026</span>
        </div>
      </div>

      <div className="teacher-card">
        <div className="te-appeal__head">
          <span className="te-avatar" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></svg>
          </span>
          <div>
            <strong>12 questions · 24 points</strong>
            <span className="teacher-meta">Moyenne estimée : 2 min / question</span>
          </div>
          <Link className="teacher-button teacher-button--small" href={`/teachers/quizzes/${params.quizId}/questions`}>
            Gérer
          </Link>
        </div>
      </div>

      <div className="teacher-card">
        <h2 className="teacher-title" style={{ fontSize: "var(--font-size-body-lg)" }}>Programmation & Calendrier</h2>
        <span className="teacher-badge">Heure de Paris (UTC+1)</span>
        <div className="te-stats-grid">
          <div className="teacher-field">
            <label className="teacher-label" htmlFor="opens-at">Date et heure d&apos;ouverture</label>
            <input className="teacher-input" id="opens-at" type="datetime-local" value={opensAt} onChange={(event) => setOpensAt(event.target.value)} />
          </div>
          <div className="teacher-field">
            <label className="teacher-label" htmlFor="closes-at">Date et heure de fermeture</label>
            <input className="teacher-input" id="closes-at" type="datetime-local" value={closesAt} onChange={(event) => setClosesAt(event.target.value)} />
          </div>
        </div>
        <div className="te-stats-grid">
          <div className="te-stat-card">
            <strong>{duration} min</strong>
            <span>Durée autorisée · Chronomètre strict</span>
            <input
              className="teacher-input"
              type="number"
              min={5}
              max={180}
              value={duration}
              onChange={(event) => setDuration(Number(event.target.value))}
              aria-label="Durée autorisée en minutes"
            />
          </div>
          <div className="te-stat-card">
            <strong>{attempts} seule{attempts > 1 ? "s" : ""}</strong>
            <span>Tentatives · Sans rattrapage auto</span>
            <input
              className="teacher-input"
              type="number"
              min={1}
              max={5}
              value={attempts}
              onChange={(event) => setAttempts(Number(event.target.value))}
              aria-label="Nombre de tentatives"
            />
          </div>
        </div>
      </div>

      <Link className="teacher-card te-final-row" href={`/teachers/quizzes/${params.quizId}/rules`}>
        <span className="te-avatar" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
        </span>
        <div>
          <strong>Règles et concentration</strong>
          <span>Surveillance active · Mode plein écran strict</span>
        </div>
        <span className="teacher-badge teacher-badge--success">Configuré</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
      </Link>

      <div className="teacher-card">
        <h2 className="teacher-title" style={{ fontSize: "var(--font-size-body-lg)" }}>Vérification de sécurité</h2>
        <div className="te-security-grid">
          <div className="te-stat-card"><strong>Actif</strong><span>Anti-triche</span></div>
          <div className="te-stat-card"><strong>Actif</strong><span>Ordre aléatoire</span></div>
          <div className="te-stat-card"><strong>Non requis</strong><span>Code PIN</span></div>
        </div>
      </div>

      <button className="teacher-button teacher-button--primary te-button-block" type="button" onClick={save} disabled={saving}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 3h11l3 3v15H5zM8 3v6h8V3M8 21v-7h8v7" /></svg>
        {saving ? "Enregistrement..." : "Enregistrer les modifications"}
      </button>
      <p className="te-hint">Dernière sauvegarde automatique il y a 3 minutes.</p>

      <div className="teacher-actions" style={{ marginTop: "var(--spacing-16)" }}>
        <Link className="teacher-button teacher-button--small" href={`/teachers/quizzes/${params.quizId}/session`}>Suivi de session</Link>
        <Link className="teacher-button teacher-button--small" href={`/teachers/quizzes/${params.quizId}/monitor`}>Surveillance</Link>
      </div>
    </section>
  );
}
