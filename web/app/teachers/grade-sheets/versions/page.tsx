"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  demoVersions,
  fetchTeacherExtra,
  mutateTeacherExtra,
  normalizeVersions,
  saveDemoVersions,
  TEACHER_DEMO_COURSE,
  type GradeSheetVersions,
  type TeacherExtraResult,
  type SheetVersionStatus,
} from "../../../../lib/teacher-extras";

function statusLabel(status: SheetVersionStatus): string {
  if (status === "expired") return "Périmée";
  if (status === "sent") return "Envoyée";
  return "Prête";
}

function statusClass(status: SheetVersionStatus): string {
  if (status === "expired") return "teacher-badge--error";
  if (status === "sent") return "teacher-badge--success";
  return "teacher-badge--warning";
}

export default function GradeSheetVersionsPage() {
  const [result, setResult] = useState<TeacherExtraResult<GradeSheetVersions> | null>(null);
  const [courseId, setCourseId] = useState(TEACHER_DEMO_COURSE.id);
  const [justTransmitted, setJustTransmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  const load = useCallback(() => {
    setResult(null);
    setFeedback(null);
    const query = new URLSearchParams(window.location.search);
    setJustTransmitted(query.get("transmitted") === "1");
    const wanted = query.get("course") || TEACHER_DEMO_COURSE.id;
    setCourseId(wanted);
    fetchTeacherExtra<GradeSheetVersions>(
      `/courses/${wanted}/grade-sheets`,
      normalizeVersions,
      () => ({ ...demoVersions(), courseId: wanted }),
    ).then(setResult);
  }, []);

  useEffect(load, [load]);

  const versions = result?.value;
  const ready = versions?.versions.find((version) => version.status === "ready") ?? null;
  const expired = versions?.versions.find((version) => version.status === "expired") ?? null;

  async function transmit() {
    if (!versions || !ready || saving) return;
    setSaving(true);
    setFeedback(null);
    const applyDemo = (): GradeSheetVersions => {
      const next: GradeSheetVersions = {
        ...versions,
        versions: versions.versions.map((version) =>
          version.id === ready.id
            ? {
                ...version,
                status: "sent" as const,
                transmittedLabel: `Transmise le ${new Date().toLocaleDateString("fr-FR")} à ${new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`,
              }
            : version,
        ),
      };
      saveDemoVersions(next);
      return next;
    };
    try {
      const outcome = await mutateTeacherExtra<GradeSheetVersions>(
        `/grade-sheets`,
        {
          method: "POST",
          body: JSON.stringify({ courseId: versions.courseId, sourceVersion: ready.id }),
        },
        applyDemo,
        normalizeVersions,
      );
      setResult(outcome);
      setJustTransmitted(true);
      setFeedback({
        kind: "success",
        text: outcome.source === "api"
          ? `${ready.label} transmise à l'administration académique.`
          : `${ready.label} transmise en mode démonstration.`,
      });
    } catch (caught) {
      setFeedback({ kind: "error", text: caught instanceof Error ? caught.message : "Erreur inattendue." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <div className="teacher-card teacher-card--compact">
        <p className="te-crumb"><Link href="/teachers/grade-sheets/draft">Brouillon</Link> / Relevés officiels</p>
        <p className="te-eyebrow">{TEACHER_DEMO_COURSE.label}</p>
        <h1 className="teacher-title">Versions</h1>
        <p className="teacher-subtitle">Historique des transmissions et révisions du procès-verbal.</p>
      </div>

      {justTransmitted && (
        <div className="teacher-alert teacher-alert--success" role="status">
          Transmission enregistrée. La nouvelle version apparaît dans le journal ci-dessous.
        </div>
      )}

      {result?.notice !== "" && result !== null && (
        <div className="te-demo-notice" role="status">
          <strong>Mode démonstration.</strong>
          <span>{result.notice}</span>
        </div>
      )}

      {result === null && <div className="teacher-state">Chargement de l&apos;historique...</div>}

      {versions && (
        <>
          {expired && (
            <div className="te-alert-panel" role="alert">
              <div className="te-alert-panel__head">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M12 3 2 21h20zM12 9v5m0 3h.01" />
                </svg>
                <h2>{expired.label} périmée</h2>
                <span className="teacher-badge teacher-badge--error">Action requise</span>
              </div>
              <p>
                Une note a changé après l&apos;envoi du procès-verbal. Une modification ultérieure
                invalide cette transmission. Une nouvelle version doit être envoyée à l&apos;administration académique.
              </p>
            </div>
          )}

          <div className="te-toolbar">
            <h2 className="teacher-title" style={{ fontSize: "var(--font-size-body-lg)" }}>Journal des versions</h2>
            <span className="te-underline-link">
              {versions.versions.filter((version) => version.status !== "ready").length} versions archivées
            </span>
          </div>

          {feedback && (
            <p className={`teacher-alert teacher-alert--${feedback.kind}`} role="status">{feedback.text}</p>
          )}

          {versions.versions.map((version) => (
            <article className={`te-version-card ${version.status === "ready" ? "te-ready-strip" : ""}`} key={version.id}>
              <div className="te-version-card__head">
                <span className={`te-version-number ${
                  version.status === "sent" ? "te-version-number--sent"
                    : version.status === "ready" ? "te-version-number--ready" : ""
                }`}>
                  {version.id === "v3" && version.status === "ready" ? 3 : version.label.replace("Version ", "")}
                </span>
                <div>
                  <strong>{version.label}</strong>
                  <span>{version.transmittedLabel}</span>
                </div>
                <span className={`teacher-badge ${statusClass(version.status)}`}>{statusLabel(version.status)}</span>
              </div>

              {version.status !== "ready" && (
                <>
                  <div className="te-version-grid">
                    <div><span>EFFECTIF</span><strong>{version.students} étudiants</strong></div>
                    <div><span>MOYENNE PROMO</span><strong>{version.average.toFixed(1).replace(".", ",")} / 20</strong></div>
                  </div>
                  {version.note && <div className="te-version-note">{version.note}</div>}
                  <div className="te-version-foot">
                    <span>SHA : {version.hash}</span>
                    <button className="teacher-button teacher-button--small" type="button" onClick={() => window.print()}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                        <path d="M2 12h4v8h12v-8h4M6 12V4h12v8M9 8h6M6 16h12" />
                      </svg>
                      Consulter
                    </button>
                  </div>
                </>
              )}
            </article>
          ))}

          {ready && (
            <>
              <div className="te-ready-strip">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M4 7h12l4 5-4 5H4zM8 7v10M16 12h.01" />
                </svg>
                <span>
                  <strong>{ready.label} prête à l&apos;envoi.</strong>
                  <br />
                  {ready.transmittedLabel}
                </span>
              </div>
              <button
                className="teacher-button teacher-button--primary te-button-block"
                type="button"
                onClick={transmit}
                disabled={saving}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="m5 12 14-7-4 14-3-5z" />
                </svg>
                {saving ? "Transmission..." : `Transmettre ${ready.label}`}
              </button>
            </>
          )}

          {!ready && (
            <p className="teacher-alert teacher-alert--success">
              Toutes les versions ont été transmises. Aucune nouvelle version n&apos;est en attente.
            </p>
          )}

          <button className="teacher-button te-button-block te-button--dark" type="button" onClick={() => window.print()}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M7 3h10v6H7zM7 17H4V9h16v8h-3M7 14h10v7H7z" />
            </svg>
            Exporter en PDF (impression)
          </button>

          <div className="teacher-actions" style={{ marginTop: "var(--spacing-16)" }}>
            <Link className="teacher-button teacher-button--small" href="/teachers/grade-sheets/draft">
              Retour au brouillon
            </Link>
            <Link className="teacher-button teacher-button--small" href="/teachers/gradebook">
              Consulter le barème
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
