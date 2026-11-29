"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, errorMessage } from "../../lib/api";
import { objectIdOf, type Course } from "../../lib/types";

export default function TeacherHomePage() {
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setCourses(null);
    setError("");
    apiFetch<Course[]>("/courses")
      .then(setCourses)
      .catch((caught) => setError(errorMessage(caught)));
  }, []);

  useEffect(load, [load]);

  return (
    <section>
      <div className="teacher-page-head">
        <div>
          <h1 className="teacher-title">Mes cours</h1>
          <p className="teacher-subtitle">Choisissez un cours pour accéder à ses quizzes et aux copies.</p>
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

      {courses === null && error === "" && <div className="teacher-state">Chargement des cours...</div>}

      {courses !== null && courses.length === 0 && (
        <div className="teacher-card teacher-state">
          Aucun cours disponible pour ce compte.
        </div>
      )}

      {courses !== null && courses.length > 0 && (
        <ul className="teacher-list">
          {courses.map((course) => {
            const id = objectIdOf(course);
            return (
              <li className="teacher-card teacher-card--compact" key={id || course.title}>
                <div className="teacher-row">
                  <div className="teacher-row__main">
                    {id !== "" ? (
                      <Link className="teacher-row__title" href={`/teachers/courses/${id}`}>
                        {course.title}
                      </Link>
                    ) : (
                      <span className="teacher-row__title">{course.title}</span>
                    )}
                    {course.description && <p className="teacher-meta">{course.description}</p>}
                  </div>
                  <span className="teacher-badge">{course.code ?? "Cours"}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
