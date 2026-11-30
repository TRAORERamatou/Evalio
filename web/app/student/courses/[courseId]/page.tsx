"use client";

/** ST-03 / ST-04 — Détail d'un cours, quiz ouverts et relevé de notes. */

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  DEMO_COURSES,
  loadJoinedCourses,
  normalizeCourses,
  type StudentCourse,
} from "../../../../lib/student";
import { useStudentResource } from "../../_components/useStudentResource";
import {
  StBadge,
  StCard,
  StIcon,
  StNotice,
  StPageHead,
  StState,
} from "../../_components/ui";

type Tab = "evaluations" | "grades";

export default function CourseDetailPage() {
  const params = useParams<{ courseId: string }>();
  const courseId = params?.courseId ?? "";
  const { data, loading, notice } = useStudentResource<StudentCourse[]>(
    "/courses",
    DEMO_COURSES,
    normalizeCourses,
  );
  const [joined, setJoined] = useState<StudentCourse[]>([]);
  const [tab, setTab] = useState<Tab>("evaluations");

  useEffect(() => {
    setJoined(loadJoinedCourses());
  }, []);

  const course = [...(data ?? []), ...joined].find((item) => item.id === courseId) ?? null;

  if (loading) return <StState kind="loading" title="Chargement du cours..." />;
  if (course === null) {
    return (
      <StCard>
        <StState kind="empty" title="Cours introuvable" description="Ce cours n'est pas disponible dans votre espace." />
        <div className="st-fullstage">
          <Link className="st-button st-button--muted" href="/student">Retour aux cours</Link>
        </div>
      </StCard>
    );
  }

  const suffix = `?course=${encodeURIComponent(course.id)}`;

  return (
    <>
      <Link href="/student" className="st-course-card__action">
        <StIcon name="arrowLeft" size={16} /> Mes cours
      </Link>

      <StPageHead title={course.title} subtitle={course.teacher} eyebrow={course.code} />

      <StNotice tone="info">{notice}</StNotice>

      <div className="st-course-hero">
        <div className="st-course-hero__copy">
          <StBadge tone="primary" dot>En direct</StBadge>
          <h2 className="st-course-hero__title">Quiz en direct</h2>
          <p className="st-course-hero__lead">Répondez avec votre classe, en temps réel.</p>
        </div>
        <Link className="st-button st-button--primary" href={`/student/attempts/question${suffix}`}>
          Rejoindre avec un PIN <StIcon name="arrowRight" size={16} />
        </Link>
      </div>

      <div className="st-course-tabs" role="tablist" aria-label="Sections du cours">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "evaluations"}
          className={`st-course-tab ${tab === "evaluations" ? "st-course-tab--active" : ""}`.trim()}
          onClick={() => setTab("evaluations")}
        >
          Évaluations
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "grades"}
          className={`st-course-tab ${tab === "grades" ? "st-course-tab--active" : ""}`.trim()}
          onClick={() => setTab("grades")}
        >
          Relevé de notes
        </button>
      </div>

      {tab === "evaluations" ? (
        <>
          <h2 className="st-section-title">Évaluations</h2>
          {course.quizzes.length === 0 ? (
            <StCard>
              <StState
                kind="empty"
                title="Aucune évaluation disponible"
                description="Les évaluations de ce cours apparaîtront ici dès que l'enseignant les publiera."
              />
            </StCard>
          ) : (
            <div className="st-quiz-list">
              {course.quizzes.map((quiz) => {
                const released = quiz.state === "result";
                const href = released
                  ? `/student/results/${quiz.id}/correction`
                  : `/student/attempts/rules${suffix}&quiz=${encodeURIComponent(quiz.id)}`;
                return (
                  <article className="st-quiz-row" key={quiz.id}>
                    <span className={`st-quiz-row__icon ${released ? "st-quiz-row__icon--muted" : ""}`.trim()}>
                      <StIcon name={released ? "chart" : "lock"} size={19} />
                    </span>
                    <div className="st-quiz-row__body">
                      <StBadge tone={released ? "neutral" : "success"} dot={!released}>
                        {released ? "Résultat" : "Ouvert"}
                      </StBadge>
                      <strong className="st-quiz-row__title">{quiz.title}</strong>
                      <span className="st-quiz-row__meta">
                        <StIcon name="calendar" size={13} /> {quiz.schedule}
                      </span>
                    </div>
                    <Link
                      className={`st-quiz-row__action ${released ? "" : "st-quiz-row__action--primary"}`.trim()}
                      href={href}
                      aria-label={`Ouvrir ${quiz.title}`}
                    >
                      <StIcon name="arrowRight" size={18} />
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <StCard>
          <h2 className="st-section-title">Relevé de notes</h2>
          <StNotice tone="info">
            Les notes du contrôle continu sont publiées par l&apos;établissement après délibération.
          </StNotice>
          <div className="st-table-wrap">
            <table className="st-table">
              <thead>
                <tr>
                  <th>Évaluation</th>
                  <th>Type</th>
                  <th>Coefficient</th>
                  <th>Note</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {course.quizzes.map((quiz) => (
                  <tr key={quiz.id}>
                    <td>{quiz.title}</td>
                    <td>Devoir surveillé</td>
                    <td>3</td>
                    <td>{quiz.average ?? "En attente"}</td>
                    <td>{quiz.state === "result" ? "Publié" : "À venir"}</td>
                  </tr>
                ))}
                {course.quizzes.length === 0 && (
                  <tr><td colSpan={5}>Aucune note disponible pour ce cours.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </StCard>
      )}
    </>
  );
}
