"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { demoResult, mutateTeacherExtra } from "../../../../../lib/teacher-extras";
import { DemoNotice, LiveHeader } from "../../../_components/TeacherExtras";

type MonitorMode = "strict" | "warning" | "observation";
type Publication = "deliberation" | "immediate";

export default function QuizRulesPage() {
  const params = useParams<{ quizId: string }>();
  const [mode, setMode] = useState<MonitorMode>("warning");
  const [maxExits, setMaxExits] = useState(3);
  const [absenceSeconds, setAbsenceSeconds] = useState(10);
  const [publication, setPublication] = useState<Publication>("deliberation");
  const [shuffle, setShuffle] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const result = demoResult(null, "Règles de démonstration : la configuration n'est pas encore persistée par l'API.");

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
            settings: {
              monitoring: mode,
              maxExits,
              maxAbsenceSec: absenceSeconds,
              publication,
              shuffle,
            },
          }),
        },
        () => true,
      );
      setFeedback(outcome.source === "api" ? "Règles enregistrées auprès de l'API." : "Règles enregistrées en mode démonstration.");
    } catch (caught) {
      setFeedback(caught instanceof Error ? caught.message : "Erreur inattendue.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <LiveHeader backHref={`/teachers/quizzes/${params.quizId}/edit`} />
      <DemoNotice notice={result.notice} />
      {feedback !== "" && <p className="teacher-alert teacher-alert--success" role="status">{feedback}</p>}

      <div className="te-live-panel">
        <p className="te-quote-label" style={{ color: "var(--color-dark-on-surface)", opacity: 0.8 }}>
          Configuration de session
        </p>
        <h1 className="teacher-title" style={{ color: "var(--color-dark-on-surface)" }}>
          Devoir 1 — Règles & concentration
        </h1>
        <span className="teacher-badge teacher-badge--success">Actif</span>
      </div>

      <h2 className="te-section-title">Mode de surveillance anti-triche</h2>
      <p className="teacher-meta">1 sélection requise</p>
      <div className="te-rule-options">
        <button className={`te-rule-option ${mode === "strict" ? "te-rule-option--selected" : ""}`} type="button" onClick={() => setMode("strict")}>
          <span className="te-rule-option__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3 4 6v6c0 4 3 7 8 9 5-2 8-5 8-9V6z" /></svg>
          </span>
          <span className="te-rule-option__body">
            <strong>Strict</strong>
            <span>1re sortie d&apos;écran éliminatoire avec verrouillage immédiat du devoir.</span>
          </span>
          <span className={`te-radio ${mode === "strict" ? "te-radio--on" : ""}`} aria-hidden="true" />
        </button>
        <button className={`te-rule-option ${mode === "warning" ? "te-rule-option--selected" : ""}`} type="button" onClick={() => setMode("warning")}>
          <span className="te-rule-option__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
          </span>
          <span className="te-rule-option__body">
            <strong>Avertissement <span className="te-new-tag">Recommandé</span></strong>
            <span>Rappels visuels progressifs, 3e sortie éliminatoire automatique.</span>
          </span>
          <span className={`te-radio ${mode === "warning" ? "te-radio--on" : ""}`} aria-hidden="true" />
        </button>
        <button className={`te-rule-option ${mode === "observation" ? "te-rule-option--selected" : ""}`} type="button" onClick={() => setMode("observation")}>
          <span className="te-rule-option__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" /></svg>
          </span>
          <span className="te-rule-option__body">
            <strong>Observation</strong>
            <span>Sorties consignées dans le journal, sans exclusion automatique.</span>
          </span>
          <span className={`te-radio ${mode === "observation" ? "te-radio--on" : ""}`} aria-hidden="true" />
        </button>
      </div>

      <h2 className="te-section-title">Seuils et tolérances</h2>
      <div className="teacher-card">
        <div className="te-toolbar">
          <div>
            <strong>Sortie éliminatoire</strong>
            <span className="teacher-meta">Avertissements avant rejet</span>
          </div>
          <div className="teacher-actions">
            <button className="te-icon-button" type="button" onClick={() => setMaxExits(Math.max(1, maxExits - 1))} aria-label="Réduire le seuil">−</button>
            <span className="te-weight">{maxExits} sorties max</span>
            <button className="te-icon-button te-icon-button--primary" type="button" onClick={() => setMaxExits(Math.min(10, maxExits + 1))} aria-label="Augmenter le seuil">+</button>
          </div>
        </div>
        <div className="te-toolbar" style={{ marginTop: "var(--spacing-16)" }}>
          <div>
            <strong>Absence max. d&apos;écran</strong>
            <span className="teacher-meta">Perte de focus sur micro-coupure</span>
          </div>
          <span className="teacher-badge teacher-badge--warning">Tolérance courte</span>
        </div>
        <div className="te-big-stepper">
          <button className="te-icon-button" type="button" onClick={() => setAbsenceSeconds(Math.max(3, absenceSeconds - 2))} aria-label="Réduire la tolérance">−</button>
          <span><strong>{absenceSeconds} s</strong></span>
          <button className="te-icon-button te-icon-button--primary" type="button" onClick={() => setAbsenceSeconds(absenceSeconds + 2)} aria-label="Augmenter la tolérance">+</button>
        </div>
      </div>

      <h2 className="te-section-title">Modalité de publication des résultats</h2>
      <div className="teacher-card">
        <button className={`te-rule-option ${publication === "deliberation" ? "te-rule-option--selected" : ""}`} type="button" onClick={() => setPublication("deliberation")}>
          <span className="te-rule-option__body">
            <strong>Après délibération <span className="te-new-tag">Recommandé</span></strong>
            <span>Les notes et corrections sont retenues jusqu&apos;à validation finale de l&apos;enseignant.</span>
          </span>
          <span className={`te-radio ${publication === "deliberation" ? "te-radio--on" : ""}`} aria-hidden="true" />
        </button>
        <button className={`te-rule-option ${publication === "immediate" ? "te-rule-option--selected" : ""}`} type="button" onClick={() => setPublication("immediate")}>
          <span className="te-rule-option__body">
            <strong>Immédiate</strong>
            <span>Publication instantanée du score global et corrigé en fin d&apos;évaluation.</span>
          </span>
          <span className={`te-radio ${publication === "immediate" ? "te-radio--on" : ""}`} aria-hidden="true" />
        </button>
      </div>

      <h2 className="te-section-title">Options de distribution</h2>
      <div className="te-switch-row">
        <div>
          <strong>Mélanger questions et options</strong>
          <span>Ordre aléatoire et unique généré individuellement pour chaque étudiant.</span>
        </div>
        <button className="te-switch" type="button" role="switch" aria-checked={shuffle} aria-label="Mélanger questions et options" onClick={() => setShuffle(!shuffle)} />
      </div>

      <p className="te-hint">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M12 3l8 4v5c0 5-3 8-8 9-5-1-8-4-8-9V7zM9 12l2 2 4-4" />
        </svg>
        Ces paramètres seront appliqués en temps réel dès le lancement du code PIN par le superviseur.
      </p>

      <button className="teacher-button teacher-button--primary te-button-block" type="button" onClick={save} disabled={saving}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m4 12 5 5L20 6" /></svg>
        {saving ? "Enregistrement..." : "Enregistrer les règles"}
      </button>

      <div className="teacher-actions" style={{ marginTop: "var(--spacing-16)" }}>
        <Link className="teacher-button teacher-button--small" href={`/teachers/quizzes/${params.quizId}/edit`}>
          Retour à l&apos;éditeur de quiz
        </Link>
      </div>
    </section>
  );
}
