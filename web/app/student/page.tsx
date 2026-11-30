"use client";

/** ST-01 — Mes cours : recherche, filtres et cartes de cours. */

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  DEMO_COURSES,
  loadJoinedCourses,
  normalizeCourses,
  type StudentCourse,
} from "../../lib/student";
import { useStudentResource } from "./_components/useStudentResource";
import {
  StBadge,
  StCard,
  StIcon,
  StNotice,
  StPageHead,
  StState,
  type StIconName,
} from "./_components/ui";

type Filter = "all" | "open" | "result";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Tous" },
  { id: "open", label: "Ouvert" },
  { id: "result", label: "Résultat" },
];

function status(course: StudentCourse): { label: string; tone: "success" | "neutral" | "primary" } {
  if (course.status === "open") return { label: "Ouvert", tone: "success" };
  if (course.status === "result") return { label: "Résultat", tone: "primary" };
  return { label: "Au repos", tone: "neutral" };
}

function actionLabel(course: StudentCourse): string {
  if (course.status === "open") return "Ouvrir";
  if (course.status === "result") return "Détail des notes";
  return "Consulter";
}

export default function StudentCoursesPage() {
  const { data, loading, notice } = useStudentResource<StudentCourse[]>(
    "/courses",
    DEMO_COURSES,
    normalizeCourses,
  );
  const [joined, setJoined] = useState<StudentCourse[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    setJoined(loadJoinedCourses());
  }, []);

  const courses = useMemo(() => {
    const all = data ?? [];
    const extras = joined.filter((item) => !all.some((existing) => existing.id === item.id));
    return [...all, ...extras];
  }, [data, joined]);

  const counts = {
    all: courses.length,
    open: courses.filter((course) => course.status === "open").length,
    result: courses.filter((course) => course.status === "result").length,
  };

  const visible = courses.filter((course) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = query === "" ||
      course.title.toLowerCase().includes(query) ||
      course.code.toLowerCase().includes(query);
    const matchesFilter = filter === "all" ||
      (filter === "open" && course.status === "open") ||
      (filter === "result" && (course.status === "result" || course.quizzes.some((quiz) => quiz.state === "result")));
    return matchesSearch && matchesFilter;
  });

  return (
    <>
      <StPageHead title="Mes cours" eyebrow="Espace étudiant" />

      <StNotice tone="info">{notice}</StNotice>

      <div className="st-toolbar">
        <div className="st-search">
          <StIcon name="search" size={18} />
          <input
            className="st-input"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher un cours..."
            aria-label="Rechercher un cours"
          />
        </div>
        <div className="st-chips" role="group" aria-label="Filtrer les cours">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`st-chip ${filter === item.id ? "st-chip--active" : ""}`.trim()}
              onClick={() => setFilter(item.id)}
              aria-pressed={filter === item.id}
            >
              {item.label}
              <span className="st-chip__count">{counts[item.id]}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <StState kind="loading" title="Chargement de vos cours..." />
      ) : visible.length === 0 ? (
        <StCard>
          <StState
            kind="empty"
            title="Aucun cours ne correspond"
            description="Modifiez votre recherche ou rejoignez un cours avec le code donné par votre enseignant."
          />
        </StCard>
      ) : (
        <div className="st-course-grid">
          {visible.map((course) => {
            const current = status(course);
            return (
              <article className="st-course-card" key={course.id}>
                <div className="st-course-card__top">
                  <StBadge tone={current.tone} dot={current.tone === "success"}>{current.label}</StBadge>
                  <span className="st-course-card__meta">{course.code}</span>
                </div>
                <div className="st-course-card__body">
                  <span className={`st-course-card__icon ${course.status === "idle" ? "st-course-card__icon--muted" : ""}`.trim()}>
                    <StIcon name={course.icon} size={22} />
                  </span>
                  <h2 className="st-course-card__title">{course.title}</h2>
                  {course.subtitle !== "" && <p className="st-course-card__subtitle">{course.subtitle}</p>}
                  <span className="st-course-card__meta">{course.teacher}</span>
                </div>
                <div className="st-course-card__foot">
                  <span className="st-course-card__meta">
                    {course.quizzes.length === 0 ? "Aucune évaluation" : `${course.quizzes.length} évaluation(s)`}
                  </span>
                  <Link className="st-course-card__action" href={`/student/courses/${course.id}`}>
                    {actionLabel(course)} <StIcon name="chevronRight" size={14} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="st-floating-action">
        <Link className="st-button st-button--primary" href="/student/courses/join">
          <StIcon name="plus" size={18} /> Rejoindre un cours
        </Link>
      </div>
    </>
  );
}
