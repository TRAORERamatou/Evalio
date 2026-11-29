"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch, errorMessage } from "../../../../../lib/api";
import {
  isAttemptUngraded,
  objectIdOf,
  writtenAnswers,
  type Attempt,
} from "../../../../../lib/types";

type Feedback = { kind: "error" | "success"; text: string };

export default function DeliberationPage() {
  const params = useParams<{ quizId: string }>();
  const quizId = params.quizId;

  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [deliberated, setDeliberated] = useState(false);
  const [released, setReleased] = useState(false);
  const [appealDeadline, setAppealDeadline] = useState("");
  const [appealAnswersAt, setAppealAnswersAt] = useState("");
  const [pendingAction, setPendingAction] = useState<"deliberate" | "release" | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const load = useCallback(() => {
    setAttempts(null);
    setLoadError("");
    setFeedback(null);
    apiFetch<Attempt[]>(`/quizzes/${quizId}/attempts`)
      .then((data) => {
        setAttempts(data);
        const query = new URLSearchParams(window.location.search);
        setDeliberated(query.get("deliberated") === "1");
        setReleased(query.get("released") === "1");
      })
      .catch((caught) => setLoadError(errorMessage(caught)));
  }, [quizId]);

  useEffect(load, [load]);

  const total = attempts?.length ?? 0;
  const ungraded = useMemo(
    () => (attempts ?? []).filter(isAttemptUngraded).length,
    [attempts],
  );
  const writtenCount = useMemo(
    () => writtenAnswers(attempts ?? []).length,
    [attempts],
  );

  async function deliberate() {
    setPendingAction("deliberate");
    setFeedback(null);
    try {
      await apiFetch(`/quizzes/${quizId}/deliberate`, { method: "POST" });
      setDeliberated(true);
      setFeedback({ kind: "success", text: "Délibération enregistrée." });
    } catch (caught) {
      setFeedback({ kind: "error", text: errorMessage(caught) });
    } finally {
      setPendingAction(null);
    }
  }

  async function release() {
    setPendingAction("release");
    setFeedback(null);
    const body: Record<string, string> = {};
    if (appealDeadline !== "") body.appealDeadline = new Date(appealDeadline).toISOString();
    if (appealAnswersAt !== "") body.appealAnswersAt = new Date(appealAnswersAt).toISOString();
    try {
      await apiFetch(`/quizzes/${quizId}/release`, {
        method: "POST",
        body: JSON.stringify(body),
      });
      setReleased(true);
      setFeedback({ kind: "success", text: "Résultats publiés." });
    } catch (caught) {
      setFeedback({ kind: "error", text: errorMessage(caught) });
    } finally {
      setPendingAction(null);
    }
  }

  const gradingHref = `/teachers/quizzes/${quizId}/grading${deliberated || released ? "?deliberated=1" : ""}`;

  return (
    <section>
      <div className="teacher-page-head">
        <div>
          <p className="teacher-subtitle">
            <Link href={`/teachers/quizzes/${quizId}/attempts`}>Tentatives du quiz</Link>
          </p>
          <h1 className="teacher-title">Délibération et publication</h1>
          <p className="teacher-subtitle">La délibération exige toutes les copies corrigées.</p>
        </div>
        <Link className="teacher-button" href={gradingHref}>Corriger les copies</Link>
      </div>

      {loadError !== "" && (
        <div className="teacher-alert teacher-alert--error" role="alert">
          {loadError}
          <p><button className="teacher-button teacher-button--small" type="button" onClick={load}>Réessayer</button></p>
        </div>
      )}

      {feedback && (
        <p className={`teacher-alert teacher-alert--${feedback.kind}`} role="status">
          {feedback.text}
        </p>
      )}

      {attempts === null && loadError === "" && <div className="teacher-state">Chargement du bilan...</div>}

      {attempts !== null && (
        <div className="teacher-card">
          {total === 0 && <p className="teacher-alert">Aucune tentative à délibérer pour ce quiz.</p>}

          <div className="teacher-stats">
            <div className="teacher-stat">
              <span className="teacher-stat__value">{total}</span>
              <span className="teacher-stat__label">Copies totales</span>
            </div>
            <div className="teacher-stat">
              <span className="teacher-stat__value">{writtenCount}</span>
              <span className="teacher-stat__label">Réponses écrites</span>
            </div>
            <div className="teacher-stat">
              <span className="teacher-stat__value">{ungraded}</span>
              <span className="teacher-stat__label">Restantes à noter</span>
            </div>
          </div>

          <div className="teacher-row">
            <span className={`teacher-badge ${deliberated ? "teacher-badge--success" : "teacher-badge--warning"}`}>
              Délibéré : {deliberated ? "oui" : "non"}
            </span>
            <span className={`teacher-badge ${released ? "teacher-badge--success" : "teacher-badge--warning"}`}>
              Publié : {released ? "oui" : "non"}
            </span>
          </div>

          <div className="teacher-actions">
            <button
              className="teacher-button teacher-button--primary"
              type="button"
              disabled={pendingAction !== null || deliberated || released || total === 0 || ungraded > 0}
              onClick={deliberate}
            >
              {pendingAction === "deliberate" ? "Délibération..." : "Délibérer le quiz"}
            </button>
          </div>

          <div className="teacher-field">
            <label className="teacher-label" htmlFor="appealDeadline">Date limite de réclamation (optionnelle)</label>
            <input
              className="teacher-input"
              id="appealDeadline"
              type="datetime-local"
              value={appealDeadline}
              onChange={(event) => setAppealDeadline(event.target.value)}
            />
          </div>
          <div className="teacher-field">
            <label className="teacher-label" htmlFor="appealAnswersAt">Date de publication des réponses (optionnelle)</label>
            <input
              className="teacher-input"
              id="appealAnswersAt"
              type="datetime-local"
              value={appealAnswersAt}
              onChange={(event) => setAppealAnswersAt(event.target.value)}
            />
          </div>

          <button
            className="teacher-button teacher-button--primary"
            type="button"
            disabled={pendingAction !== null || !deliberated || released}
            onClick={release}
          >
            {pendingAction === "release" ? "Publication..." : "Publier les résultats"}
          </button>
        </div>
      )}

      {attempts !== null && attempts.length > 0 && (
        <div className="teacher-card teacher-card--compact">
          <p className="teacher-label">Historique des révisions par copie</p>
          <div className="teacher-actions">
            {attempts.map((attempt, position) => {
              const id = objectIdOf(attempt);
              return id !== "" ? (
                <Link
                  className="teacher-button teacher-button--small"
                  key={id || position}
                  href={`/teachers/attempts/${id}/revisions`}
                >
                  Copie {position + 1}
                </Link>
              ) : null;
            })}
          </div>
        </div>
      )}
    </section>
  );
}
