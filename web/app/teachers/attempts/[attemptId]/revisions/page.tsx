"use client";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, errorMessage } from "../../../../../lib/api";
import { formatHundredths, objectIdOf, type GradeRevision } from "../../../../../lib/types";

export default function RevisionsPage() {
  const params = useParams<{ attemptId: string }>();
  const attemptId = params.attemptId;
  const [revisions, setRevisions] = useState<GradeRevision[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setRevisions(null);
    setError("");
    apiFetch<GradeRevision[]>(`/attempts/${attemptId}/revisions`)
      .then(setRevisions)
      .catch((caught) => setError(errorMessage(caught)));
  }, [attemptId]);

  useEffect(load, [load]);

  return (
    <section>
      <div className="teacher-page-head">
        <div>
          <h1 className="teacher-title">Historique des révisions</h1>
          <p className="teacher-subtitle">Tentative {attemptId}</p>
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

      {revisions === null && error === "" && <div className="teacher-state">Chargement de l&apos;historique...</div>}

      {revisions !== null && revisions.length === 0 && (
        <div className="teacher-card teacher-state">Aucune révision enregistrée pour cette copie.</div>
      )}

      {revisions !== null && revisions.length > 0 && (
        <ul className="teacher-list">
          {revisions.map((revision, index) => {
            const rose = revision.newValue >= revision.oldValue;
            return (
              <li className="teacher-card teacher-card--compact" key={objectIdOf(revision) || index}>
                <div className="teacher-row">
                  <div className="teacher-row__main">
                    <span className="teacher-row__title">
                      {formatHundredths(revision.oldValue)} → {formatHundredths(revision.newValue)}
                    </span>
                    <p className="teacher-meta">
                      {revision.questionId ? `Question ${revision.questionId} • ` : ""}
                      {new Date(revision.createdAt).toLocaleString("fr-FR")}
                    </p>
                    <p className="teacher-meta">Motif : {revision.reason}</p>
                  </div>
                  <span className={`teacher-badge ${rose ? "teacher-badge--success" : "teacher-badge--error"}`}>
                    {rose ? "Hausse" : "Baisse"}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
