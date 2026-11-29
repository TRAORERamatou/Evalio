"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiFetch, errorMessage } from "../../../../../lib/api";
import {
  formatHundredths,
  writtenAnswers,
  type Attempt,
  type GradingItem,
} from "../../../../../lib/types";

type Feedback = { kind: "error" | "success"; text: string };

export default function GradingPage() {
  const params = useParams<{ quizId: string }>();
  const quizId = params.quizId;

  const [attempts, setAttempts] = useState<Attempt[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [index, setIndex] = useState(0);
  const [points, setPoints] = useState("");
  const [comment, setComment] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [postDeliberation, setPostDeliberation] = useState(false);
  const loadedKey = useRef("");

  const items = useMemo<GradingItem[]>(() => writtenAnswers(attempts ?? []), [attempts]);
  const item = items[index];

  const load = useCallback(() => {
    setAttempts(null);
    setLoadError("");
    setFeedback(null);
    loadedKey.current = "";
    apiFetch<Attempt[]>(`/quizzes/${quizId}/attempts`)
      .then((data) => {
        setAttempts(data);
        const query = new URLSearchParams(window.location.search);
        setPostDeliberation(query.get("deliberated") === "1" || query.get("released") === "1");
        const wanted = query.get("attemptId");
        if (wanted) {
          const found = writtenAnswers(data).findIndex((entry) => entry.attemptId === wanted);
          setIndex(found >= 0 ? found : 0);
        } else {
          setIndex(0);
        }
      })
      .catch((caught) => setLoadError(errorMessage(caught)));
  }, [quizId]);

  useEffect(load, [load]);

  // La saisie suit la copie affichée ; les centièmes sont affichés en points.
  useEffect(() => {
    if (!item) return;
    const key = `${item.attemptId}:${item.questionId}`;
    if (loadedKey.current === key) return;
    loadedKey.current = key;
    setPoints(item.awarded === null || item.awarded === undefined ? "" : formatHundredths(item.awarded));
    setComment(item.comment ?? "");
    setReason("");
    setFeedback(null);
  }, [item]);

  async function save() {
    if (!item || saving) return;
    setFeedback(null);

    const parsed = Number(points.replace(",", "."));
    if (!Number.isFinite(parsed) || parsed < 0) {
      setFeedback({ kind: "error", text: "Entrez une note numérique valide." });
      return;
    }
    const awarded = Math.round(parsed * 100);
    if (item.maxPoints !== undefined && awarded > item.maxPoints) {
      setFeedback({
        kind: "error",
        text: `La note ne peut pas dépasser ${formatHundredths(item.maxPoints)}.`,
      });
      return;
    }
    if (postDeliberation && reason.trim() === "") {
      setFeedback({
        kind: "error",
        text: "Un motif de révision est obligatoire après délibération.",
      });
      return;
    }

    setSaving(true);
    try {
      await apiFetch(`/attempts/${item.attemptId}/grades/${item.questionId}`, {
        method: "PATCH",
        body: JSON.stringify({
          awarded,
          ...(comment.trim() !== "" ? { comment: comment.trim() } : {}),
          ...(reason.trim() !== "" ? { reason: reason.trim() } : {}),
        }),
      });
      setAttempts((current) =>
        (current ?? []).map((attempt) =>
          attempt.id !== item.attemptId && attempt._id !== item.attemptId
            ? attempt
            : {
                ...attempt,
                answers: (attempt.answers ?? []).map((answer) =>
                  answer.questionId !== item.questionId
                    ? answer
                    : { ...answer, awarded, comment: comment.trim() || undefined },
                ),
              },
        ),
      );
      setReason("");
      setFeedback({ kind: "success", text: "Note enregistrée." });
    } catch (caught) {
      setFeedback({ kind: "error", text: errorMessage(caught) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <div className="teacher-page-head">
        <div>
          <p className="teacher-subtitle">
            <Link href={`/teachers/quizzes/${quizId}/attempts`}>Tentatives du quiz</Link>
          </p>
          <h1 className="teacher-title">Correction des réponses écrites</h1>
          <p className="teacher-subtitle">
            Les points sont saisis en points et stockés en centièmes par l&apos;API.
          </p>
        </div>
        <Link
          className="teacher-button"
          href={`/teachers/quizzes/${quizId}/deliberation`}
        >
          Délibération
        </Link>
      </div>

      {loadError !== "" && (
        <div className="teacher-alert teacher-alert--error" role="alert">
          {loadError}
          <p><button className="teacher-button teacher-button--small" type="button" onClick={load}>Réessayer</button></p>
        </div>
      )}

      {attempts === null && loadError === "" && <div className="teacher-state">Chargement des copies...</div>}

      {attempts !== null && items.length === 0 && (
        <div className="teacher-card teacher-state">
          Aucune réponse écrite à corriger pour ce quiz.
        </div>
      )}

      {item && (
        <div className="teacher-card">
          <div className="teacher-row">
            <div className="teacher-row__main">
              <span className="teacher-row__title">
                {item.student} — copie {index + 1}/{items.length}
              </span>
              <p className="teacher-meta">{item.questionLabel}</p>
            </div>
            <span className={`teacher-badge ${item.awarded === null || item.awarded === undefined ? "teacher-badge--warning" : "teacher-badge--success"}`}>
              {item.awarded === null || item.awarded === undefined ? "À corriger" : "Corrigée"}
            </span>
          </div>

          {feedback && (
            <p className={`teacher-alert teacher-alert--${feedback.kind}`} role="status">
              {feedback.text}
            </p>
          )}

          <p className="teacher-label">Réponse de l&apos;étudiant</p>
          <div className="teacher-answer">{item.answerText || "(Aucune réponse)"}</div>

          <div className="teacher-field">
            <label className="teacher-label" htmlFor="points">
              Points {item.maxPoints !== undefined && `/ ${formatHundredths(item.maxPoints)}`}
            </label>
            <input
              className="teacher-input"
              id="points"
              type="text"
              inputMode="decimal"
              value={points}
              onChange={(event) => setPoints(event.target.value)}
              placeholder="0,00"
            />
          </div>

          <div className="teacher-field">
            <label className="teacher-label" htmlFor="comment">Commentaire (optionnel)</label>
            <textarea
              className="teacher-textarea"
              id="comment"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
            />
          </div>

          {postDeliberation && (
            <div className="teacher-field">
              <label className="teacher-label" htmlFor="reason">Motif de révision (obligatoire)</label>
              <input
                className="teacher-input"
                id="reason"
                type="text"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </div>
          )}

          <div className="teacher-actions">
            <button
              className="teacher-button"
              type="button"
              disabled={index === 0 || saving}
              onClick={() => setIndex(index - 1)}
            >
              Précédent
            </button>
            <button
              className="teacher-button teacher-button--primary"
              type="button"
              disabled={saving}
              onClick={save}
            >
              {saving ? "Enregistrement..." : "Enregistrer"}
            </button>
            <button
              className="teacher-button"
              type="button"
              disabled={index + 1 >= items.length || saving}
              onClick={() => setIndex(index + 1)}
            >
              Suivant
            </button>
            <Link
              className="teacher-button teacher-button--small"
              href={`/teachers/attempts/${item.attemptId}/revisions`}
            >
              Historique des révisions
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
