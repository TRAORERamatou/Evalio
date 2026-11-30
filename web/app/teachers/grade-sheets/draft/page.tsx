"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_DRAFT,
  DEFAULT_VERSIONS,
  demoDraft,
  demoVersions,
  draftAverage,
  fetchTeacherExtra,
  mutateTeacherExtra,
  normalizeDraft,
  saveDemoDraft,
  saveDemoVersions,
  TEACHER_DEMO_COURSE,
  type DraftGrade,
  type DraftStudent,
  type GradeSheetDraft,
  type TeacherExtraResult,
} from "../../../../lib/teacher-extras";

const COMPONENT_LABELS: Record<string, string> = {
  attendance: "Assiduité",
  "devoir-1": "Devoir surveillé 1",
  "devoir-2": "Devoir surveillé 2",
};

function shownAverage(student: DraftStudent): number | null {
  return student.average ?? draftAverage(student);
}

function formatAverage(value: number | null): string {
  return value === null ? "—" : value.toFixed(1).replace(".", ",");
}

export default function GradeSheetDraftPage() {
  const router = useRouter();
  const [result, setResult] = useState<TeacherExtraResult<GradeSheetDraft> | null>(null);
  const [courseId, setCourseId] = useState(TEACHER_DEMO_COURSE.id);
  const [editing, setEditing] = useState<{ studentId: string; componentId: string } | null>(null);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  const load = useCallback(() => {
    setResult(null);
    setFeedback(null);
    setEditing(null);
    const query = new URLSearchParams(window.location.search);
    const wanted = query.get("course") || TEACHER_DEMO_COURSE.id;
    setCourseId(wanted);
    fetchTeacherExtra<GradeSheetDraft>(
      `/courses/${wanted}/grade-sheet`,
      normalizeDraft,
      () => ({ ...demoDraft(), courseId: wanted }),
    ).then(setResult);
  }, []);

  useEffect(load, [load]);

  const draft = result?.value;
  const students = draft?.students ?? [];
  const totalGrades = students.reduce((sum, student) => sum + student.grades.length, 0);
  const filledGrades = students.reduce(
    (sum, student) => sum + student.grades.filter((grade) => grade.value !== null || grade.status === "absent").length,
    0,
  );
  const averages = students.map(shownAverage);
  const complete = averages.every((average) => average !== null);
  const promoAverage = complete
    ? Math.round(((averages.reduce((sum, item) => sum + (item ?? 0), 0)) / Math.max(averages.length, 1)) * 10) / 10
    : null;

  function startEdit(studentId: string, componentId: string, current: DraftGrade) {
    setEditing({ studentId, componentId });
    setValue(current.value === null ? "" : String(current.value));
    setFeedback(null);
  }

  async function saveGrade() {
    if (!draft || !editing || saving) return;
    const parsed = Number(value.replace(",", "."));
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 20) {
      setFeedback({ kind: "error", text: "Saisissez une note entre 0 et 20." });
      return;
    }
    setSaving(true);
    const applyDemo = (): GradeSheetDraft => {
      const next: GradeSheetDraft = {
        ...draft,
        students: draft.students.map((student) => {
          if (student.id !== editing.studentId) return student;
          const grades = student.grades.map((grade) =>
            grade.componentId === editing.componentId
              ? { ...grade, value: parsed, status: "saisie" as const }
              : grade,
          );
          const recomputed: DraftStudent = { ...student, grades, average: undefined };
          return { ...recomputed, average: draftAverage(recomputed) ?? undefined };
        }),
      };
      saveDemoDraft(next);
      return next;
    };
    try {
      const outcome = await mutateTeacherExtra<GradeSheetDraft>(
        `/courses/${draft.courseId}/components/${editing.componentId}/grades/${editing.studentId}`,
        { method: "PUT", body: JSON.stringify({ value: parsed }) },
        applyDemo,
        normalizeDraft,
      );
      const next = outcome.source === "api" ? applyDemo() : outcome.value;
      setResult({ ...outcome, value: next });
      setEditing(null);
      setFeedback({
        kind: "success",
        text: `Note ${formatAverage(parsed)}/20 enregistrée${outcome.source === "demo" ? " en mode démonstration" : ""}.`,
      });
    } catch (caught) {
      setFeedback({ kind: "error", text: caught instanceof Error ? caught.message : "Erreur inattendue." });
    } finally {
      setSaving(false);
    }
  }

  async function transmit() {
    if (!draft || !complete || saving) return;
    setSaving(true);
    const applyDemo = () => {
      const versions = demoVersions();
      saveDemoVersions({
        ...versions,
        versions: versions.versions.map((version) =>
          version.id === "v3"
            ? {
                ...version,
                status: "sent" as const,
                transmittedLabel: `Transmise le ${new Date().toLocaleDateString("fr-FR")} à ${new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`,
              }
            : version,
        ),
      });
      return DEFAULT_VERSIONS;
    };
    try {
      const outcome = await mutateTeacherExtra(
        `/courses/${draft.courseId}/grade-sheets`,
        { method: "POST", body: JSON.stringify({ version: 3 }) },
        applyDemo,
      );
      setFeedback({
        kind: "success",
        text: outcome.source === "api"
          ? "Relevé transmis à l'administration académique."
          : "Relevé transmis en mode démonstration.",
      });
      router.push("/teachers/grade-sheets/versions?transmitted=1");
    } catch (caught) {
      setFeedback({ kind: "error", text: caught instanceof Error ? caught.message : "Erreur inattendue." });
      setSaving(false);
    }
  }

  return (
    <section>
      <div className="teacher-card teacher-card--compact">
        <p className="te-crumb"><Link href="/teachers/gradebook">Barème</Link> / Relevés</p>
        <p className="te-eyebrow">{draft?.sessionLabel ?? TEACHER_DEMO_COURSE.sessionLabel}</p>
        <div className="te-page-heading">
          <h1 className="teacher-title">Brouillon</h1>
          <span className="teacher-badge teacher-badge--warning">Brouillon non soumis</span>
        </div>
        <p className="teacher-subtitle">{students.length} inscrit(s)</p>
      </div>

      {result?.notice !== "" && result !== null && (
        <div className="te-demo-notice" role="status">
          <strong>Mode démonstration.</strong>
          <span>{result.notice}</span>
        </div>
      )}

      {result === null && <div className="teacher-state">Chargement du relevé...</div>}

      {draft && (
        <>
          {!complete && (
            <div className="te-warning-panel" role="alert">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M7 3h10v18l-3-2-2 2-2-2-3 2zM9 8h6M9 12h4" />
              </svg>
              <div>
                <strong>1 note en attente : pas de moyenne finale.</strong>
                <p>
                  Toutes les notes doivent être renseignées pour calculer la moyenne et débloquer la
                  transmission au secrétariat académique.
                </p>
              </div>
            </div>
          )}

          <div className="te-stats-grid">
            <div className="te-stat-card">
              <strong>{filledGrades}/{totalGrades}</strong>
              <span>Évaluations saisies</span>
              <div className="te-progress">
                <span className="te-progress__fill" style={{ width: `${(filledGrades / Math.max(totalGrades, 1)) * 100}%` }} />
              </div>
            </div>
            <div className="te-stat-card">
              <strong>{formatAverage(promoAverage)}/20</strong>
              <span>Moyenne promo</span>
              <div className="te-progress">
                <span className="te-progress__fill" style={{ width: complete ? "100%" : "12%" }} />
              </div>
              <span>{complete ? "Prête pour transmission" : "Bloquée par saisie"}</span>
            </div>
          </div>

          <div className="te-toolbar">
            <h2 className="teacher-title" style={{ fontSize: "var(--font-size-body-lg)" }}>Fiches de notation</h2>
            <span className="te-underline-link">Ordre alphabétique</span>
          </div>

          {feedback && (
            <p className={`teacher-alert teacher-alert--${feedback.kind}`} role="status">{feedback.text}</p>
          )}

          {students.map((student) => {
            const average = shownAverage(student);
            return (
              <article className="te-student-card" key={student.id}>
                <div className="te-student-card__head">
                  <span className="te-avatar" aria-hidden="true">{student.initials}</span>
                  <div>
                    <span className="te-student-card__name">{student.name}</span>
                    <span className="te-student-card__matricule">Matricule : {student.matricule}</span>
                  </div>
                  <span className={`te-average ${average === null ? "te-average--empty" : ""}`}>
                    <small>MOYENNE</small>
                    {formatAverage(average)}{average === null ? "" : "/20"}
                  </span>
                </div>

                {student.grades.map((grade) => {
                  const isEditing = editing?.studentId === student.id && editing.componentId === grade.componentId;
                  return (
                    <div className="te-grade-row" key={grade.componentId}>
                      <span>{COMPONENT_LABELS[grade.componentId] ?? grade.componentId}</span>
                      {isEditing ? (
                        <span className="te-grade-row__value">
                          <input
                            className="te-grade-input"
                            type="text"
                            inputMode="decimal"
                            value={value}
                            autoFocus
                            onChange={(event) => setValue(event.target.value)}
                            aria-label={`Note ${COMPONENT_LABELS[grade.componentId] ?? grade.componentId}`}
                          />
                          <button className="teacher-button teacher-button--small" type="button" onClick={saveGrade} disabled={saving}>
                            {saving ? "..." : "Enregistrer"}
                          </button>
                        </span>
                      ) : grade.status === "absent" ? (
                        <span className="te-grade-row__value te-grade-row__value--absent">
                          absent
                          <button
                            className="teacher-button teacher-button--small"
                            type="button"
                            onClick={() => startEdit(student.id, grade.componentId, grade)}
                          >
                            Saisir
                          </button>
                        </span>
                      ) : grade.status === "attente" || grade.value === null ? (
                        <span className="te-grade-row__value te-grade-row__value--pending">
                          en attente ·
                          <button
                            className="teacher-button teacher-button--small"
                            type="button"
                            onClick={() => startEdit(student.id, grade.componentId, grade)}
                          >
                            Saisir
                          </button>
                        </span>
                      ) : (
                        <span className="te-grade-row__value">{formatAverage(grade.value)}/20</span>
                      )}
                    </div>
                  );
                })}
              </article>
            );
          })}

          <button
            className="teacher-button te-button-block"
            type="button"
            disabled={!complete || saving}
            onClick={transmit}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            Transmettre le relevé
          </button>
          <p className="te-lock-note">
            {complete
              ? "Toutes les notes sont renseignées : la transmission est débloquée."
              : `Renseignez la note de ${students.find((student) => shownAverage(student) === null)?.name ?? "l'étudiant"} pour activer la transmission.`}
          </p>

          <div className="teacher-actions" style={{ marginTop: "var(--spacing-16)" }}>
            <Link className="teacher-button teacher-button--small" href="/teachers/grade-sheets/versions">
              Voir les versions transmises
            </Link>
            <button
              className="teacher-button teacher-button--small"
              type="button"
              onClick={() => {
                saveDemoDraft(DEFAULT_DRAFT);
                load();
              }}
            >
              Rétablir le brouillon démo
            </button>
          </div>
        </>
      )}
    </section>
  );
}
