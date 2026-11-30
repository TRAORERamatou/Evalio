"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_QUESTIONS,
  fetchTeacherExtra,
  normalizeQuestions,
  type QuizQuestion,
  type TeacherExtraResult,
} from "../../../../../lib/teacher-extras";
import { DemoNotice, LiveHeader } from "../../../_components/TeacherExtras";

export default function QuizQuestionsPage() {
  const params = useParams<{ quizId: string }>();
  const [result, setResult] = useState<TeacherExtraResult<QuizQuestion[]> | null>(null);
  const [feedback, setFeedback] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);

  const load = useCallback(() => {
    setFeedback("");
    fetchTeacherExtra<QuizQuestion[]>(
      `/quizzes/${params.quizId}/questions`,
      normalizeQuestions,
      () => DEFAULT_QUESTIONS.map((question) => ({ ...question })),
    ).then(setResult);
  }, [params.quizId]);

  useEffect(load, [load]);

  const questions = result?.value ?? [];
  const totalPoints = questions.reduce((sum, question) => sum + question.points, 0);

  function toggle(id: string) {
    setExpanded((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  return (
    <section>
      <LiveHeader backHref={`/teachers/quizzes/${params.quizId}/edit`} />
      <DemoNotice notice={result?.notice ?? ""} />
      {feedback !== "" && <p className="teacher-alert teacher-alert--success" role="status">{feedback}</p>}

      <div className="te-page-heading">
        <div>
          <p className="te-eyebrow">Configuration de l&apos;évaluation</p>
          <h1 className="teacher-title">Questions du quiz</h1>
        </div>
        <span className="teacher-badge">Devoir 1 · MD301</span>
      </div>

      <div className="te-live-panel">
        <div className="te-toolbar">
          <span className="teacher-badge teacher-badge--success">12 questions</span>
          <span className="teacher-badge teacher-badge--warning">Total barème 24 pts</span>
        </div>
        <p className="te-banner__note" style={{ color: "var(--color-dark-on-surface)" }}>Moyenne 2 pts / question</p>
      </div>

      <div className="te-alert-panel" role="alert">
        <div className="te-alert-panel__head">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <h2>Questions figées</h2>
        </div>
        <p>
          Contrainte stricte : toute modification sera verrouillée dès la première tentative d&apos;un étudiant.
          Réalisez attentivement vos barèmes et énoncés.
        </p>
      </div>

      <div className="teacher-card">
        <h2 className="teacher-title" style={{ fontSize: "var(--font-size-body-lg)" }}>Équilibre de l&apos;évaluation</h2>
        <div className="te-progress te-progress--segmented">
          <span className="te-progress__segment" style={{ width: "79%", background: "var(--color-dark-surface)" }} />
          <span className="te-progress__segment" style={{ width: "21%", background: "var(--color-primary)" }} />
        </div>
        <div className="te-legend">
          <span>11 QCM & Multiples (19 pts)</span>
          <span>1 Rédactionnelle (5 pts)</span>
        </div>
      </div>

      {result === null && <div className="teacher-state">Chargement des questions...</div>}

      <h2 className="te-section-title">Ordre de passage · Glisser pour réordonner</h2>
      <ul className="teacher-list">
        {questions.map((question, index) => (
          <li className={`teacher-card ${question.type === "Question rédigée" ? "te-card--excluded" : ""}`} key={question.id}>
            <div className="te-appeal__head">
              <span className="te-podium__rank">{index === 8 ? 9 : index + 1}</span>
              <div className="te-appeal__identity">
                <span className="teacher-badge">{question.type}</span>
                <p className="te-appeal__question">{question.text}</p>
              </div>
              <span className="teacher-badge teacher-badge--success">{question.points / 100} pts</span>
              <button
                className="te-icon-button"
                type="button"
                aria-label={`Modifier ${question.id}`}
                onClick={() => setFeedback(`Édition de ${question.id} simulée en mode démonstration.`)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m4 20 4-1 11-11-3-3L5 16zM14 6l3 3" /></svg>
              </button>
            </div>
            <div className="te-toolbar">
              <span className="teacher-meta">{question.detail}</span>
              <span className="teacher-meta">{question.duration}</span>
            </div>
            <button className="te-underline-link" type="button" style={{ border: 0, background: "transparent", cursor: "pointer" }} onClick={() => toggle(question.id)}>
              {expanded.includes(question.id) ? "Réduire" : "Voir le détail"}
            </button>
            {expanded.includes(question.id) && (
              <div className="te-quote">
                <span className="te-quote-label">Détail de la question {question.id}</span>
                <p>{question.text} — {question.detail}. Barème : {question.points / 100} points.</p>
              </div>
            )}
          </li>
        ))}
      </ul>

      <button
        className="teacher-button teacher-button--primary te-button-block"
        type="button"
        onClick={() => setFeedback("Ajout de question simulé en mode démonstration.")}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        Ajouter une question
      </button>
      <p className="te-lock-note">Barème total affiché : {totalPoints / 100} pts.</p>
    </section>
  );
}
