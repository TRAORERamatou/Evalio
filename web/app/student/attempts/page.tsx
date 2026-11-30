"use client";

/** Liste des tentatives et de leur état (complément de la navigation). */

import Link from "next/link";
import { DEMO_ATTEMPTS, type AttemptState, type StudentAttempt } from "../../../lib/student";
import { useStudentResource } from "../_components/useStudentResource";
import { StBadge, StCard, StIcon, StNotice, StPageHead, StState } from "../_components/ui";

const STATE_META: Record<AttemptState, { label: string; tone: "primary" | "success" | "warning" | "error" | "neutral" | "info" }> = {
  todo: { label: "À démarrer", tone: "primary" },
  running: { label: "En cours", tone: "warning" },
  grading: { label: "En correction", tone: "info" },
  released: { label: "Résultat publié", tone: "success" },
  excluded: { label: "Exclu", tone: "error" },
};

function hrefFor(attempt: StudentAttempt): string {
  if (attempt.state === "todo") return "/student/attempts/rules";
  if (attempt.state === "released") return "/student/results";
  if (attempt.state === "excluded") return "/student/attempts/ended";
  if (attempt.state === "running") return "/student/attempts/question?n=9";
  return "/student/results/not-released";
}

export default function StudentAttemptsPage() {
  const { data, loading, notice } = useStudentResource<StudentAttempt[]>(
    "/quizzes",
    DEMO_ATTEMPTS,
  );

  return (
    <>
      <StPageHead
        title="Mes tentatives"
        subtitle="Suivi des épreuves commencées, remises et exclues."
        eyebrow="Évaluations"
      />
      <StNotice tone="info">{notice}</StNotice>

      {loading ? (
        <StState kind="loading" title="Chargement des tentatives..." />
      ) : (
        <StCard>
          <div className="st-table-wrap">
            <table className="st-table">
              <thead>
                <tr>
                  <th>Évaluation</th>
                  <th>Cours</th>
                  <th>Date</th>
                  <th>État</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {(data ?? []).map((attempt) => (
                  <tr key={attempt.id}>
                    <td>
                      <strong>{attempt.quizTitle}</strong>
                      <div className="st-course-card__meta">{attempt.detail}</div>
                    </td>
                    <td>{attempt.courseTitle}</td>
                    <td>{attempt.dateLabel}</td>
                    <td>
                      <StBadge tone={STATE_META[attempt.state].tone}>
                        {STATE_META[attempt.state].label}
                      </StBadge>
                    </td>
                    <td>
                      <Link className="st-course-card__action" href={hrefFor(attempt)}>
                        {attempt.action} <StIcon name="chevronRight" size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </StCard>
      )}
    </>
  );
}
