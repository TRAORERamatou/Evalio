"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ConfirmDialog } from "../../_components/ConfirmDialog";
import {
  DEFAULT_GRADEBOOK,
  demoGradebook,
  fetchTeacherExtra,
  mutateTeacherExtra,
  normalizeGradebook,
  saveDemoGradebook,
  TEACHER_DEMO_COURSE,
  type Gradebook,
  type GradeComponent,
  type TeacherExtraResult,
} from "../../../lib/teacher-extras";

const SEGMENT_TONES = [
  "var(--color-primary)",
  "var(--color-dark-surface)",
  "var(--color-text-muted)",
  "var(--color-text-secondary)",
];

export default function GradebookPage() {
  const [result, setResult] = useState<TeacherExtraResult<Gradebook> | null>(null);
  const [courseId, setCourseId] = useState(TEACHER_DEMO_COURSE.id);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  const load = useCallback(() => {
    setFeedback(null);
    const query = new URLSearchParams(window.location.search);
    const wanted = query.get("course") || TEACHER_DEMO_COURSE.id;
    setCourseId(wanted);
    setResult(null);
    fetchTeacherExtra<Gradebook>(
      `/courses/${wanted}/gradebook`,
      normalizeGradebook,
      () => ({ ...demoGradebook(), courseId: wanted }),
    ).then(setResult);
  }, []);

  useEffect(load, [load]);

  const gradebook = result?.value;
  const components = gradebook?.components ?? [];
  const total = components.reduce((sum, item) => sum + item.weight, 0);
  const base = Math.max(total, 100);

  function apply(change: (current: Gradebook) => Gradebook) {
    setResult((current) => (current ? { ...current, value: change(current.value) } : current));
  }

  function adjust(id: string, delta: number) {
    apply((current) => ({
      ...current,
      components: current.components.map((item) =>
        item.id === id ? { ...item, weight: Math.min(100, Math.max(0, item.weight + delta)) } : item,
      ),
    }));
  }

  function remove(id: string) {
    apply((current) => ({
      ...current,
      components: current.components.filter((item) => item.id !== id),
    }));
  }

  function add() {
    const name = newName.trim();
    if (name === "") {
      setFeedback({ kind: "error", text: "Donnez un nom à la composante à ajouter." });
      return;
    }
    const component: GradeComponent = {
      id: `component-${Date.now()}`,
      name,
      description: "Évaluation locale du cours",
      weight: 0,
    };
    apply((current) => ({ ...current, components: [...current.components, component] }));
    setNewName("");
    setFeedback({ kind: "success", text: `Composante « ${name} » ajoutée. Ajustez sa pondération.` });
  }

  async function save() {
    if (!gradebook || saving) return;
    if (total !== 100) {
      setFeedback({ kind: "error", text: `La pondération totale doit atteindre 100 % (actuellement ${total} %).` });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const outcome = await mutateTeacherExtra<Gradebook>(
        `/courses/${gradebook.courseId}/gradebook`,
        { method: "PUT", body: JSON.stringify({ components: gradebook.components }) },
        () => {
          saveDemoGradebook(gradebook);
          return gradebook;
        },
        normalizeGradebook,
      );
      setResult(outcome);
      setFeedback({
        kind: "success",
        text: outcome.source === "api"
          ? "Barème enregistré auprès de l'API."
          : "Barème enregistré en mode démonstration.",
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
        <p className="te-crumb"><Link href="/teachers">Mes cours</Link> / {courseId}</p>
        <p className="te-eyebrow">{gradebook?.courseLabel ?? TEACHER_DEMO_COURSE.label}</p>
        <h1 className="teacher-title">Composantes</h1>
        <p className="teacher-subtitle">Pondération des évaluations pour le calcul de la moyenne.</p>
      </div>

      {result?.notice !== "" && result !== null && (
        <div className="te-demo-notice" role="status">
          <strong>Mode démonstration.</strong>
          <span>{result.notice}</span>
        </div>
      )}

      {result === null && <div className="teacher-state">Chargement du barème...</div>}

      {gradebook && (
        <>
          <div className="te-total-card">
            <div className="te-total-card__head">
              <strong>
                Total pondération
                {total === 100 && (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="m4 12 5 5L20 6" />
                  </svg>
                )}
              </strong>
              <span className={`teacher-badge ${total === 100 ? "teacher-badge--success" : "teacher-badge--warning"}`}>
                {total} %
              </span>
            </div>
            <div className="te-progress te-progress--segmented" aria-hidden="true">
              {components.map((item, index) => (
                <span
                  className="te-progress__segment"
                  key={item.id}
                  style={{
                    width: `${(item.weight / base) * 100}%`,
                    background: SEGMENT_TONES[index % SEGMENT_TONES.length],
                  }}
                />
              ))}
            </div>
            <div className="te-legend">
              {components.map((item, index) => (
                <span key={item.id}>
                  <i style={{ background: SEGMENT_TONES[index % SEGMENT_TONES.length] }} />
                  {item.name} ({item.weight} %)
                </span>
              ))}
            </div>
          </div>

          {feedback && (
            <p className={`teacher-alert teacher-alert--${feedback.kind}`} role="status">{feedback.text}</p>
          )}

          <ul className="teacher-list">
            {components.map((item) => (
              <li className="te-component" key={item.id}>
                <div className="te-component__head">
                  <span className="te-avatar" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d="M8 4h8a2 2 0 0 1 2 2v14H6V6a2 2 0 0 1 2-2zM9 9h6M9 13h6M9 17h3" />
                    </svg>
                  </span>
                  <div>
                    <span className="te-component__name">{item.name}</span>
                    <span className="te-component__description">{item.description || "Évaluation du cours"}</span>
                  </div>
                  <div className="te-component__actions">
                    <button
                      className="te-icon-button"
                      type="button"
                      onClick={() => setPendingDelete(item.id)}
                      aria-label={`Supprimer ${item.name}`}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                        <path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5m4-5v5" />
                      </svg>
                    </button>
                    <span className="te-icon-button" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <circle cx="9" cy="5" r="1.5" /><circle cx="15" cy="5" r="1.5" />
                        <circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" />
                        <circle cx="9" cy="19" r="1.5" /><circle cx="15" cy="19" r="1.5" />
                      </svg>
                    </span>
                  </div>
                </div>
                <div className="te-component__slider">
                  <button className="te-icon-button" type="button" onClick={() => adjust(item.id, -5)} aria-label={`Réduire ${item.name}`}>−</button>
                  <div className="te-progress">
                    <span className="te-progress__fill" style={{ width: `${item.weight}%` }} />
                  </div>
                  <button className="te-icon-button" type="button" onClick={() => adjust(item.id, 5)} aria-label={`Augmenter ${item.name}`}>+</button>
                  <span className="te-weight">{item.weight} %</span>
                </div>
              </li>
            ))}
          </ul>

          <div className="teacher-card teacher-card--compact">
            <div className="teacher-actions">
              <input
                className="teacher-input"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder="Nom de la nouvelle composante"
                aria-label="Nom de la nouvelle composante"
              />
              <button className="teacher-button" type="button" onClick={add}>Ajouter une composante</button>
            </div>
          </div>

          <button
            className="teacher-button teacher-button--primary te-button-block"
            type="button"
            onClick={save}
            disabled={saving || total !== 100}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M5 3h11l3 3v15H5zM8 3v6h8V3M8 21v-7h8v7" />
            </svg>
            {saving ? "Enregistrement..." : "Enregistrer"}
          </button>

          {total !== 100 && (
            <p className="te-lock-note">Ajustez les pondérations pour atteindre exactement 100 % avant l&apos;enregistrement.</p>
          )}

          <div className="teacher-actions" style={{ marginTop: "var(--spacing-16)" }}>
            <Link className="teacher-button teacher-button--small" href="/teachers/grade-sheets/draft">
              Voir le relevé brouillon
            </Link>
            <Link className="teacher-button teacher-button--small" href="/teachers/grade-sheets/versions">
              Voir les versions transmises
            </Link>
            <button
              className="teacher-button teacher-button--small"
              type="button"
              onClick={() => apply(() => ({ ...DEFAULT_GRADEBOOK, courseId }))}
            >
              Rétablir le barème démo
            </button>
          </div>
        </>
      )}
    </section>
  );
}
