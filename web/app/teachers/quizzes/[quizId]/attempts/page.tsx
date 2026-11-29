"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, errorMessage } from "../../../../../lib/api";
import {
  formatHundredths,
  isAttemptUngraded,
  objectIdOf,
  studentName,
  writtenAnswers,
  type Attempt,
} from "../../../../../lib/types";

export default function QuizAttemptsPage() {
  const params = useParams<{ quizId: string }>();
  const quizId = params.quizId;
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setAttempts(null);
    setError("");
    apiFetch<Attempt[]>(`/quizzes/${quizId}/attempts`)
      .then(setAttempts)
      .catch((caught) => setError(errorMessage(caught)));
  }, [quizId]);

  useEffect(load, [load]);

  const gradingHref = `/teachers/quizzes/${quizId}/grading`;
  const courseId = attempts?.find((attempt) => attempt.courseId)?.courseId;

  return (
    <section>
      <div className="teacher-page-head">
        <div>
          {courseId && <p className="teacher-subtitle"><Link href={`/teachers/courses/${courseId}`}>Retour au cours</Link></p>}
          <h1 className="teacher-title">Tentatives du quiz</h1>
          <p className="teacher-subtitle">Corrigez les réponses écrites, puis délibérez et publiez.</p>
        </div>
        <div className="teacher-actions">
          <Link className="teacher-button" href={gradingHref}>Corriger les copies</Link>
          <Link className="teacher-button teacher-button--primary" href={`/teachers/quizzes/${quizId}/deliberation`}>
            Délibération
          </Link>
        </div>
      </div>

      {error !== "" && (
        <div className="teacher-alert teacher-alert--error" role="alert">
          {error}
          <p><button className="teacher-button teacher-button--small" type="button" onClick={load}>Réessayer</button></p>
        </div>
      )}

      {attempts === null && error === "" && <div className="teacher-state">Chargement des tentatives...</div>}

      {attempts !== null && attempts.length === 0 && (
        <div className="teacher-card teacher-state">Aucune tentative déposée pour ce quiz.</div>
      )}

      {attempts !== null && attempts.length > 0 && (
        <ul className="teacher-list">
          {attempts.map((attempt, index) => {
            const id = objectIdOf(attempt);
            const ungraded = isAttemptUngraded(attempt);
            const writtenCount = writtenAnswers([attempt]).length;
            return (
              <li className="teacher-card teacher-card--compact" key={id || index}>
                <div className="teacher-row">
                  <div className="teacher-row__main">
                    <span className="teacher-row__title">{studentName(attempt)}</span>
                    <p className="teacher-meta">
                      Tentative {attempt.number ?? "—"} • {writtenCount} réponse(s) écrite(s) • score {formatHundredths(attempt.score)} / {formatHundredths(attempt.maxScore)}
                    </p>
                  </div>
                  <span className={`teacher-badge ${ungraded ? "teacher-badge--warning" : "teacher-badge--success"}`}>
                    {ungraded ? "À corriger" : "Corrigée"}
                  </span>
                  <div className="teacher-actions">
                    {id !== "" && (
                      <Link className="teacher-button teacher-button--small" href={`${gradingHref}?attemptId=${id}`}>
                        Corriger
                      </Link>
                    )}
                    {id !== "" && (
                      <Link className="teacher-button teacher-button--small" href={`/teachers/attempts/${id}/revisions`}>
                        Révisions
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
