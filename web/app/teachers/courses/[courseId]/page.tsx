"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, errorMessage } from "../../../../lib/api";
import { objectIdOf, type Quiz } from "../../../../lib/types";

export default function CourseQuizzesPage() {
  const params = useParams<{ courseId: string }>();
  const courseId = params.courseId;
  const [quizzes, setQuizzes] = useState<Quiz[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setQuizzes(null);
    setError("");
    apiFetch<Quiz[]>(`/courses/${courseId}/quizzes`)
      .then(setQuizzes)
      .catch((caught) => setError(errorMessage(caught)));
  }, [courseId]);

  useEffect(load, [load]);

  return (
    <section>
      <div className="teacher-page-head">
        <div>
          <p className="teacher-subtitle"><Link href="/teachers">Mes cours</Link></p>
          <h1 className="teacher-title">Quizzes du cours</h1>
        </div>
        <button className="teacher-button teacher-button--small" type="button" onClick={load}>
          Actualiser
        </button>
      </div>

      {error !== "" && (
        <div className="teacher-alert teacher-alert--error" role="alert">
          {error}
          <p><button className="teacher-button teacher-button--small" type="button" onClick={load}>Réessayer</button></p>
        </div>
      )}

      {quizzes === null && error === "" && <div className="teacher-state">Chargement des quizzes...</div>}

      {quizzes !== null && quizzes.length === 0 && (
        <div className="teacher-card teacher-state">Aucun quiz dans ce cours.</div>
      )}

      {quizzes !== null && quizzes.length > 0 && (
        <ul className="teacher-list">
          {quizzes.map((quiz) => {
            const id = objectIdOf(quiz);
            return (
              <li className="teacher-card teacher-card--compact" key={id || quiz.title}>
                <div className="teacher-row">
                  <div className="teacher-row__main">
                    {id !== "" ? (
                      <Link className="teacher-row__title" href={`/teachers/quizzes/${id}/attempts`}>
                        {quiz.title}
                      </Link>
                    ) : (
                      <span className="teacher-row__title">{quiz.title}</span>
                    )}
                    <p className="teacher-meta">Tentatives, correction, délibération et publication</p>
                  </div>
                  {quiz.status && <span className="teacher-badge">{quiz.status}</span>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
