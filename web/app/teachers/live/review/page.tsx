"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  currentLiveQuestion,
  DEFAULT_LIVE,
  demoLive,
  fetchTeacherExtra,
  LIVE_FINAL_RANKING,
  normalizeLive,
  saveDemoLive,
  type LiveState,
  type TeacherExtraResult,
} from "../../../../lib/teacher-extras";
import { DemoNotice, LiveHeader } from "../../_components/TeacherExtras";

/** Bilan figé de la question 3, tel que présenté dans la frame TE-22. */
const REVIEW_VOTES: Record<string, number> = { A: 24, B: 4, C: 2, D: 1 };

export default function LiveReviewPage() {
  const router = useRouter();
  const [result, setResult] = useState<TeacherExtraResult<LiveState> | null>(null);
  const [view, setView] = useState<"live" | "final">("live");
  const [feedback, setFeedback] = useState("");

  const load = useCallback(() => {
    const query = new URLSearchParams(window.location.search);
    setView(query.get("final") === "1" ? "final" : "live");
    const sessionId = query.get("session") || DEFAULT_LIVE.sessionId;
    fetchTeacherExtra<LiveState>(
      `/live-sessions/${sessionId}`,
      normalizeLive,
      () => ({ ...demoLive(), sessionId }),
    ).then(setResult);
  }, []);

  useEffect(load, [load]);

  const live = result?.value;
  const question = live ? currentLiveQuestion(live) : null;
  const reviewTotal = Object.values(REVIEW_VOTES).reduce((sum, count) => sum + count, 0);

  function update(change: (current: LiveState) => LiveState) {
    setResult((current) => (current ? { ...current, value: change(current.value) } : current));
  }

  function nextQuestion() {
    if (!live) return;
    const nextIndex = live.questionIndex >= 10 ? 1 : live.questionIndex + 1;
    const nextState: LiveState = {
      ...live,
      questionIndex: nextIndex,
      secondsLeft: live.timePerQuestion,
      showCorrection: false,
    };
    saveDemoLive(nextState);
    router.push(`/teachers/live/question?session=${live.sessionId}`);
  }

  return (
    <section>
      <LiveHeader />

      <DemoNotice notice={result?.notice ?? ""} />
      {feedback !== "" && <p className="teacher-alert teacher-alert--success" role="status">{feedback}</p>}
      {result === null && <div className="teacher-state">Chargement du bilan...</div>}

      {live && question && (
        <>
          <div className="te-progress-label">
            <span>Q{question.index} / {question.total} · Progression du quiz</span>
            <strong>{Math.round((question.index / question.total) * 100)} %</strong>
          </div>
          <div className="te-steps" aria-hidden="true">
            {Array.from({ length: question.total }, (_, index) => {
              const step = index + 1;
              return (
                <span
                  className={`te-step ${step < question.index ? "te-step--done" : ""} ${step === question.index ? "te-step--current" : ""}`}
                  key={step}
                />
              );
            })}
          </div>

          <div className="te-recap">
            <span className="te-quote-label">Question posée</span>
            <blockquote>« {question.text} »</blockquote>
            <small>{question.topic} · {question.points} pts · 8,4 s en moyenne</small>
          </div>

          <div className="te-live-metrics">
            <div className="te-success-stat">
              <span className="te-quote-label">Réussite</span>
              <strong>78 %</strong>
              <span>24 / 31 étudiants</span>
            </div>
            <div className="te-stat-card">
              <span className="te-quote-label">Rythme</span>
              <strong>8,4 s</strong>
              <span>↓ 1,2 s · plus rapide</span>
              <div className="te-progress">
                <span className="te-progress__fill" style={{ width: "72%" }} />
              </div>
            </div>
          </div>

          <div className="te-distribution">
            <div className="te-distribution__head">
              <div>
                <strong>Distribution des réponses</strong>
                <span>Promotion · {live.connectedCount} participants actifs</span>
              </div>
              <span className="teacher-badge teacher-badge--success"><span className="te-dot" /> Direct</span>
            </div>
            {question.options.map((option) => {
              const votes = REVIEW_VOTES[option.id] ?? option.votes;
              const percent = Math.round((votes / Math.max(reviewTotal, 1)) * 100);
              return (
                <div className="te-distribution__row" key={option.id}>
                  <div className="te-distribution__line">
                    <span className={`te-option__letter ${question.correctIds.includes(option.id) ? "te-option--leading" : ""}`}>
                      {option.id}
                    </span>
                    <span style={{ flex: 1 }}>{option.label}</span>
                    <strong>{percent} % ({votes})</strong>
                  </div>
                  <div className="te-progress">
                    <span className="te-progress__fill" style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="te-toolbar">
            <div className="teacher-actions">
              <button
                className={`te-chip ${view === "live" ? "te-tab--active" : ""}`}
                type="button"
                onClick={() => setView("live")}
              >
                Podium en direct
              </button>
              <button
                className={`te-chip ${view === "final" ? "te-tab--active" : ""}`}
                type="button"
                onClick={() => setView("final")}
              >
                Classement final
              </button>
            </div>
          </div>

          {view === "live" ? (
            <div className="te-podium">
              <div className="te-podium__head">
                <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)" }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8" />
                  </svg>
                  <div>
                    <strong>Podium en direct</strong>
                    <span>Après {question.index} questions posées</span>
                  </div>
                </div>
                <span className="teacher-badge teacher-badge--success"><span className="te-dot" /> Actualisé</span>
              </div>

              <div className="te-podium__stage">
                {[live.podium[1], live.podium[0], live.podium[2]].map((entry) =>
                  entry ? (
                    <div
                      className={`te-podium__entry ${entry.rank === 1 ? "te-podium__entry--leader" : ""}`}
                      key={entry.rank}
                    >
                      <span className="te-podium__rank">{entry.rank}</span>
                      <span className="te-podium__avatar">{entry.initials}</span>
                      <strong>{entry.name}</strong>
                      <span className="te-podium__points">{entry.points.toLocaleString("fr-FR")} pts</span>
                      <span>{entry.detail}</span>
                    </div>
                  ) : null,
                )}
              </div>

              {live.podium[3] && (
                <div className="te-final-row" style={{ marginTop: "var(--spacing-12)" }}>
                  <span className="te-podium__rank">{live.podium[3].rank}</span>
                  <span className="te-podium__avatar">{live.podium[3].initials}</span>
                  <div>
                    <strong>{live.podium[3].name}</strong>
                    <span>{live.podium[3].detail}</span>
                  </div>
                  <em>{live.podium[3].points.toLocaleString("fr-FR")} pts</em>
                </div>
              )}
            </div>
          ) : (
            <div className="te-podium">
              <div className="te-podium__head">
                <div>
                  <strong>Classement final</strong>
                  <span>Session terminée · 32 élèves</span>
                </div>
                <span className="teacher-badge teacher-badge--warning">Top 15 % affiché</span>
              </div>
              <div className="te-final-list">
                {LIVE_FINAL_RANKING.map((entry) => (
                  <div className={`te-final-row ${entry.name === "Vous" ? "te-final-row--me" : ""}`} key={entry.rank}>
                    <span className="te-podium__rank">{entry.rank}</span>
                    <span className="te-podium__avatar">{entry.initials}</span>
                    <div>
                      <strong>{entry.name}</strong>
                      <span>{entry.detail}</span>
                    </div>
                    <em>{entry.points.toLocaleString("fr-FR")} points</em>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="te-switch-row">
            <div>
              <strong>Afficher le corrigé aux étudiants</strong>
              <span>Projette l&apos;explication et le diagramme UML.</span>
            </div>
            <button
              className="te-switch"
              type="button"
              role="switch"
              aria-checked={live.showCorrection}
              aria-label="Afficher le corrigé aux étudiants"
              onClick={() => {
                update((current) => ({ ...current, showCorrection: !current.showCorrection }));
                setFeedback(
                  live.showCorrection
                    ? "Corrigé masqué pour les étudiants."
                    : "Corrigé diffusé en mode démonstration.",
                );
              }}
            />
          </div>

          <button className="teacher-button teacher-button--primary te-button-block" type="button" onClick={nextQuestion}>
            Passer à la Question {live.questionIndex >= 10 ? 1 : live.questionIndex + 1}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 12h16m-6-6 6 6-6 6" />
            </svg>
          </button>

          <div className="te-inline-actions">
            <button
              className="te-underline-link"
              type="button"
              style={{ border: 0, background: "transparent", cursor: "pointer" }}
              onClick={() => setFeedback("Session mise en pause en mode démonstration.")}
            >
              Mettre la session en pause
            </button>
            <button
              className="te-underline-link"
              type="button"
              style={{ border: 0, background: "transparent", cursor: "pointer" }}
              onClick={() => setFeedback("Question rejouée en mode démonstration.")}
            >
              Rejouer la question
            </button>
          </div>
        </>
      )}
    </section>
  );
}
