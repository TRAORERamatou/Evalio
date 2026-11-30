"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import {
  DEFAULT_ATTEMPT_DETAIL,
  mutateTeacherExtra,
} from "../../../../../lib/teacher-extras";

export default function GrantAttemptPage() {
  const params = useParams<{ quizId: string }>();
  const [attempts, setAttempts] = useState(1);
  const [extraMinutes, setExtraMinutes] = useState(0);
  const [reason, setReason] = useState("Appel pendant le devoir");
  const [resetExits, setResetExits] = useState(true);
  const [keepAnswers, setKeepAnswers] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  const student = DEFAULT_ATTEMPT_DETAIL;

  async function grant() {
    if (saving) return;
    if (reason.trim() === "") {
      setFeedback({ kind: "error", text: "Le motif de la dérogation est obligatoire." });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const outcome = await mutateTeacherExtra(
        `/quizzes/${params.quizId}/grants`,
        {
          method: "POST",
          body: JSON.stringify({
            studentId: student.matricule,
            attempts,
            extraMinutes,
            reason: reason.trim(),
            resetExits,
            keepAnswers,
          }),
        },
        () => true,
      );
      setFeedback({
        kind: "success",
        text: `Tentative exceptionnelle accordée à ${student.student}${outcome.source === "demo" ? " en mode démonstration" : ""}. La session est débloquée.`,
      });
    } catch (caught) {
      setFeedback({ kind: "error", text: caught instanceof Error ? caught.message : "Erreur inattendue." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <p className="te-crumb">
        <Link href={`/teachers/quizzes/${params.quizId}/attempts`}>Tentatives du quiz</Link>
      </p>
      <div className="te-info-card">
        <span className="teacher-badge teacher-badge--warning">Dérogation d&apos;évaluation · Devoir 1</span>
        <h1 className="teacher-title">Accorder une tentative exceptionnelle</h1>
        <p className="teacher-subtitle">
          Ajustez les paramètres de reprise sous traçabilité académique.
        </p>
      </div>

      <div className="te-live-panel">
        <div className="te-appeal__head">
          <span className="te-avatar te-avatar--dark" aria-hidden="true">{student.initials}</span>
          <div className="te-appeal__identity">
            <span className="te-appeal__name" style={{ color: "var(--color-dark-on-surface)" }}>{student.student}</span>
            <span className="te-appeal__meta" style={{ color: "var(--color-dark-on-surface)", opacity: 0.8 }}>
              Matricule : {student.matricule}
            </span>
          </div>
          <span className="teacher-badge teacher-badge--success">L3 Info</span>
        </div>
        <div className="te-attachment">
          <span className="te-attachment__name">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M5 4h14v16H5zM9 9l6 6m0-6-6 6" />
            </svg>
            Tentative 1 clôturée pour exclusion
          </span>
        </div>
        <p className="te-banner__note" style={{ color: "var(--color-dark-on-surface)" }}>
          3 sorties d&apos;écran constatées · Verrouillée à 09:22
        </p>
      </div>

      <div className="teacher-card">
        <div className="te-toolbar">
          <strong>Nombre de tentatives accordées</strong>
          <span className="teacher-badge">Session unique</span>
        </div>
        <div className="te-big-stepper">
          <button className="te-icon-button" type="button" onClick={() => setAttempts(Math.max(1, attempts - 1))} aria-label="Retirer une tentative">−</button>
          <span><strong>{attempts}</strong> tentative{attempts > 1 ? "s" : ""}</span>
          <button className="te-icon-button te-icon-button--primary" type="button" onClick={() => setAttempts(Math.min(5, attempts + 1))} aria-label="Ajouter une tentative">+</button>
        </div>

        <div className="te-toolbar" style={{ marginTop: "var(--spacing-16)" }}>
          <strong>Temps supplémentaire accordé</strong>
          <span className="te-underline-link">Durée standard (45 min)</span>
        </div>
        <div className="te-big-stepper">
          <button className="te-icon-button" type="button" onClick={() => setExtraMinutes(Math.max(0, extraMinutes - 5))} aria-label="Retirer du temps">−</button>
          <span><strong>+{extraMinutes}</strong> min en plus</span>
          <button className="te-icon-button te-icon-button--primary" type="button" onClick={() => setExtraMinutes(extraMinutes + 5)} aria-label="Ajouter du temps">+</button>
        </div>
      </div>

      <div className="teacher-card">
        <p className="teacher-label">Motif obligatoire de la dérogation</p>
        <textarea className="teacher-textarea" value={reason} onChange={(event) => setReason(event.target.value)} />
        <p className="te-hint">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M12 8v5m0 4h.01M12 3l9 16H3z" />
          </svg>
          L&apos;étudiant a présenté un justificatif d&apos;appel d&apos;urgence ayant causé une coupure d&apos;écran de 12 s.
        </p>
      </div>

      <div className="teacher-card">
        <h2 className="teacher-title" style={{ fontSize: "var(--font-size-body-lg)" }}>Options de session</h2>
        <div className="te-switch-row">
          <div>
            <strong>Réinitialiser les sorties d&apos;écran</strong>
            <span>Remet le compteur d&apos;infractions à 0.</span>
          </div>
          <button className="te-switch" type="button" role="switch" aria-checked={resetExits} aria-label="Réinitialiser les sorties d'écran" onClick={() => setResetExits(!resetExits)} />
        </div>
        <div className="te-switch-row">
          <div>
            <strong>Conserver les réponses</strong>
            <span>14 sur 20 questions déjà sauvegardées.</span>
          </div>
          <button className="te-switch" type="button" role="switch" aria-checked={keepAnswers} aria-label="Conserver les réponses" onClick={() => setKeepAnswers(!keepAnswers)} />
        </div>
      </div>

      {feedback && (
        <p className={`teacher-alert teacher-alert--${feedback.kind}`} role="status">{feedback.text}</p>
      )}

      <button className="teacher-button teacher-button--primary te-button-block" type="button" onClick={grant} disabled={saving}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        {saving ? "Traitement..." : "Accorder la tentative"}
      </button>
      <p className="te-hint">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="m13 2-9 12h7l-1 8 9-12h-7z" />
        </svg>
        Cette action débloquera immédiatement la session d&apos;Ibrahim Kone sur son terminal.
      </p>

      <div className="teacher-actions" style={{ marginTop: "var(--spacing-16)" }}>
        <Link className="teacher-button teacher-button--small" href={`/teachers/attempts/${student.id}`}>
          Voir le détail de la tentative
        </Link>
      </div>
    </section>
  );
}
