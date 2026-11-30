"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  demoAppeals,
  fetchTeacherExtra,
  formatPoints,
  mutateTeacherExtra,
  normalizeAppeals,
  saveDemoAppeals,
  type Appeal,
  type TeacherExtraResult,
} from "../../../../lib/teacher-extras";

type Feedback = { kind: "error" | "success"; text: string };

const QUICK_REPLIES = ["Schéma validé", "Implémentation OK", "Insuffisant"];

export default function AppealReviewPage() {
  const params = useParams<{ appealId: string }>();
  const appealId = params.appealId;

  const [result, setResult] = useState<TeacherExtraResult<Appeal | null> | null>(null);
  const [score, setScore] = useState(0);
  const [response, setResponse] = useState("");
  const [showAttachment, setShowAttachment] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const load = useCallback(() => {
    setResult(null);
    setFeedback(null);
    setShowAttachment(false);
    const find = (list: Appeal[] | null): Appeal | null =>
      list?.find((item) => item.id === appealId) ?? null;
    fetchTeacherExtra<Appeal | null>(
      "/appeals",
      (raw) => find(normalizeAppeals(raw)),
      () => find(demoAppeals()),
    ).then((loaded) => {
      setResult(loaded);
      const appeal = loaded.value;
      if (appeal) {
        setScore(appeal.decision?.newScore ?? appeal.score);
        setResponse(appeal.decision?.response ?? "");
      }
    });
  }, [appealId]);

  useEffect(load, [load]);

  const appeal = result?.value ?? null;

  function adjust(delta: number) {
    if (!appeal) return;
    setScore((current) => Math.min(appeal.maxScore, Math.max(0, current + delta)));
  }

  async function decide(accepted: boolean) {
    if (!appeal || saving) return;
    setFeedback(null);
    if (response.trim() === "") {
      setFeedback({ kind: "error", text: "La réponse motivée est obligatoire pour clore le dossier." });
      return;
    }

    setSaving(true);
    const applyDemo = (): Appeal | null => {
      const decision = {
        accepted,
        response: response.trim(),
        newScore: accepted ? score : appeal.score,
        decidedAt: new Date().toISOString(),
      };
      const updated: Appeal = {
        ...appeal,
        status: accepted ? "accepted" : "rejected",
        decision,
      };
      saveDemoAppeals(
        demoAppeals().map((item) => (item.id === appeal.id ? updated : item)),
      );
      return updated;
    };

    try {
      const outcome = await mutateTeacherExtra<Appeal | null>(
        `/appeals/${appeal.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            status: accepted ? "accepted" : "rejected",
            response: response.trim(),
            score: accepted ? score : appeal.score,
          }),
        },
        applyDemo,
      );
      setResult({ ...outcome, value: outcome.value ?? applyDemo() });
      setFeedback({
        kind: "success",
        text: accepted
          ? `Réclamation acceptée. Nouvelle note : ${formatPoints(score)} / ${formatPoints(appeal.maxScore)} pts.`
          : "Réclamation rejetée avec réponse motivée.",
      });
    } catch (caught) {
      setFeedback({ kind: "error", text: caught instanceof Error ? caught.message : "Erreur inattendue." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <div className="te-live-topbar">
        <span className="te-live-topbar__brand">evalio.</span>
        <div className="teacher-actions">
          <span className="te-live-badge"><span className="te-live-badge__dot" /> SESSION LIVE</span>
          <span className="te-avatar te-avatar--dark" aria-label="Profil enseignant">TO</span>
          <Link className="te-close-button" href="/teachers/appeals" aria-label="Fermer le dossier">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M5 5l14 14M19 5 5 19" />
            </svg>
          </Link>
        </div>
      </div>

      {result?.notice !== "" && result !== null && (
        <div className="te-demo-notice" role="status">
          <strong>Mode démonstration.</strong>
          <span>{result.notice}</span>
        </div>
      )}

      {result === null && <div className="teacher-state">Chargement du dossier...</div>}
      {result !== null && appeal === null && (
        <div className="teacher-card teacher-state">
          Dossier introuvable. <Link href="/teachers/appeals">Retour aux réclamations</Link>
        </div>
      )}

      {appeal && (
        <>
          <div className="te-page-heading">
            <div>
              <div className="teacher-actions">
                <span className="teacher-badge teacher-badge--warning">DOSSIER {appeal.id}</span>
              </div>
              <p className="te-crumb">{appeal.receivedLabel}</p>
              <p className="te-eyebrow">Devoir surveillé 1 · Question 9</p>
              <h1 className="teacher-title">{appeal.question}</h1>
            </div>
          </div>

          <div className="teacher-card teacher-card--compact">
            <div className="te-appeal__head">
              <span className="te-avatar te-avatar--dark" aria-hidden="true">{appeal.initials}</span>
              <div className="te-appeal__identity">
                <span className="te-appeal__name">{appeal.student}</span>
                <span className="te-appeal__meta">ID : {appeal.ref} · {appeal.group}</span>
              </div>
              <span className={`teacher-badge ${
                appeal.status === "accepted" ? "teacher-badge--success"
                  : appeal.status === "rejected" ? "teacher-badge--error"
                    : "teacher-badge--warning"
              }`}>
                {appeal.status === "new" ? "En attente d'arbitrage" : appeal.status === "reviewing" ? "En examen" : "Traité"}
              </span>
            </div>

            <div className="te-quote">
              <span className="te-quote-label">Argumentation déposée</span>
              <p>« {appeal.argument} »</p>
            </div>

            <div className="te-attachment">
              <span className="te-attachment__name">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M6 3h9l4 4v14H6zM15 3v5h4M9 13h6M9 17h4" />
                </svg>
                {appeal.attachment}
              </span>
              <button className="teacher-button teacher-button--small" type="button" onClick={() => setShowAttachment(!showAttachment)}>
                {showAttachment ? "Masquer" : "Voir"}
              </button>
            </div>
            {showAttachment && (
              <div className="te-quote">
                <span className="te-quote-label">Extrait du justificatif</span>
                <p>
                  Schéma annoté du flux de données vers le StreamController, puis vers l&apos;interface
                  StreamBuilder. Intégrité SHA-256 certifiée (extrait de démonstration).
                </p>
              </div>
            )}
          </div>

          <div className="te-review-panel">
            <div className="te-review-panel__head">
              <span>Révision du barème</span>
              <span>Max : {formatPoints(appeal.maxScore)} pts</span>
            </div>
            <div className="te-review-grid">
              <div className="te-review-score">
                <small>Note initiale</small>
                <strong>{formatPoints(appeal.score)}/{formatPoints(appeal.maxScore)}</strong>
              </div>
              <div className="te-review-score te-review-score--new">
                <small>
                  Nouvelle note
                  {score > appeal.score && ` (+${formatPoints(score - appeal.score)} pt)`}
                </small>
                <strong>{formatPoints(score)}/{formatPoints(appeal.maxScore)}</strong>
              </div>
            </div>
            <div className="te-adjust">
              <button type="button" onClick={() => adjust(-50)} disabled={appeal.decision !== undefined} aria-label="Retirer un demi-point">−</button>
              <span>
                Ajustement fin<strong>Incrément de 0,5</strong>
              </span>
              <button type="button" onClick={() => adjust(50)} disabled={appeal.decision !== undefined} aria-label="Ajouter un demi-point">+</button>
            </div>
          </div>

          <div className="teacher-card">
            <p className="teacher-label">
              Réponse motivée obligatoire
              <span className="te-counter">{response.length} / 300</span>
            </p>
            <p className="teacher-meta">Exposez explicitement les critères d&apos;arbitrage pris en compte.</p>
            <textarea
              className="teacher-textarea"
              value={response}
              maxLength={300}
              disabled={appeal.decision !== undefined}
              onChange={(event) => setResponse(event.target.value)}
              placeholder="Ex. : Acceptée, la 3e couche est traitée dans le schéma annoté en annexe."
            />
            {appeal.decision === undefined && (
              <div className="te-chip-row">
                {QUICK_REPLIES.map((reply) => (
                  <button
                    className="te-chip"
                    key={reply}
                    type="button"
                    onClick={() => setResponse((current) => (current === "" ? reply : `${current} ${reply}`).slice(0, 300))}
                  >
                    {reply}
                  </button>
                ))}
              </div>
            )}
            <p className="te-hint">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M12 8v5m0 4h.01M12 3l9 16H3z" />
              </svg>
              Cette décision sera immédiatement notifiée à l&apos;étudiant et consignée dans l&apos;historique immuable de traçabilité R2 de l&apos;établissement.
            </p>
          </div>

          {feedback && (
            <p className={`teacher-alert teacher-alert--${feedback.kind}`} role="status">{feedback.text}</p>
          )}

          {appeal.decision === undefined ? (
            <>
              <button
                className="teacher-button teacher-button--primary te-button-block"
                type="button"
                disabled={saving}
                onClick={() => decide(true)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="m4 12 5 5L20 6" />
                </svg>
                {saving ? "Enregistrement..." : `Accepter & Enregistrer (${formatPoints(score)}/${formatPoints(appeal.maxScore)})`}
              </button>
              <button
                className="teacher-button te-button-block te-button--danger"
                type="button"
                disabled={saving}
                onClick={() => decide(false)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M5 5l14 14M19 5 5 19" />
                </svg>
                Rejeter la réclamation
              </button>
            </>
          ) : (
            <div className="teacher-card">
              <p className="teacher-badge teacher-badge--success">
                Décision consignée le {new Date(appeal.decision.decidedAt).toLocaleString("fr-FR")}
              </p>
              <p className="teacher-meta">Réponse transmise : {appeal.decision.response}</p>
              <Link className="teacher-button teacher-button--small" href="/teachers/appeals">
                Retour aux réclamations
              </Link>
            </div>
          )}
        </>
      )}
    </section>
  );
}
