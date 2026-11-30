"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  currentLiveQuestion,
  DEFAULT_LIVE,
  demoLive,
  fetchTeacherExtra,
  normalizeLive,
  saveDemoLive,
  type LiveState,
  type TeacherExtraResult,
} from "../../../../lib/teacher-extras";
import { DemoNotice, LiveHeader } from "../../_components/TeacherExtras";

export default function LiveQuestionPage() {
  const router = useRouter();
  const [result, setResult] = useState<TeacherExtraResult<LiveState> | null>(null);
  const loaded = result !== null;

  const load = useCallback(() => {
    const query = new URLSearchParams(window.location.search);
    const sessionId = query.get("session") || DEFAULT_LIVE.sessionId;
    fetchTeacherExtra<LiveState>(
      `/live-sessions/${sessionId}`,
      normalizeLive,
      () => ({ ...demoLive(), sessionId }),
    ).then(setResult);
  }, []);

  useEffect(load, [load]);

  // Le chronomètre vit côté enseignant ; l'état reste local à la session en cours.
  useEffect(() => {
    if (!loaded) return;
    const timer = window.setInterval(() => {
      setResult((current) =>
        current
          ? {
              ...current,
              value: { ...current.value, secondsLeft: Math.max(0, current.value.secondsLeft - 1) },
            }
          : current,
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, [loaded]);

  const live = result?.value;
  const question = live ? currentLiveQuestion(live) : null;
  const received = question?.options.reduce((sum, option) => sum + option.votes, 0) ?? 0;
  const leadingVotes = Math.max(...(question?.options.map((option) => option.votes) ?? [0]), 0);
  const pending = live ? Math.max(0, live.totalCount - received) : 0;

  function update(change: (current: LiveState) => LiveState) {
    setResult((current) => (current ? { ...current, value: change(current.value) } : current));
  }

  function next() {
    if (!live) return;
    const nextIndex = live.questionIndex >= 10 ? 1 : live.questionIndex + 1;
    const nextState: LiveState = {
      ...live,
      questionIndex: nextIndex,
      secondsLeft: live.timePerQuestion,
    };
    saveDemoLive(nextState);
    update(() => nextState);
  }

  return (
    <section>
      <LiveHeader />

      <DemoNotice notice={result?.notice ?? ""} />
      {result === null && <div className="teacher-state">Connexion à la session...</div>}

      {live && question && (
        <>
          <div className="te-steps" aria-label={`Question ${question.index} sur ${question.total}`}>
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

          <div className="te-live-metrics">
            <div className="te-timer-card">
              <div className="te-timer-card__head">
                <span><span className="te-dot" /> Chrono</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16" aria-hidden="true">
                  <circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 2h6" />
                </svg>
              </div>
              <strong>
                00:{String(live.secondsLeft).padStart(2, "0")}<span style={{ fontSize: 12 }}> sec</span>
              </strong>
              <div className="te-progress">
                <span className="te-progress__fill" style={{ width: `${Math.min(100, (live.secondsLeft / Math.max(live.timePerQuestion, 1)) * 100)}%` }} />
              </div>
            </div>
            <div className="te-audience-card">
              <div className="te-toolbar">
                <span>Audience active</span>
                <span className="teacher-badge teacher-badge--success">{Math.round((live.connectedCount / Math.max(live.totalCount, 1)) * 100)} %</span>
              </div>
              <strong>{live.connectedCount} / {live.totalCount} reçues</strong>
              <div className="te-progress">
                <span className="te-progress__fill" style={{ width: `${(live.connectedCount / Math.max(live.totalCount, 1)) * 100}%` }} />
              </div>
              <small>{pending} étudiants en réflexion...</small>
            </div>
          </div>

          <div className="te-question-card">
            <div className="te-question-card__head">
              <span className="teacher-badge">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="14" height="14" aria-hidden="true">
                  <path d="M5 4h14v16H5zM9 8h6M9 12h6M9 16h4" />
                </svg>
                Question {question.index} sur {question.total}
              </span>
              <span>Points : +{question.points}</span>
            </div>
            <h2>{question.text}</h2>
            <p>Session : {question.topic || live.courseLabel}</p>
          </div>

          <h2 className="te-section-title">Réponses des étudiants en temps réel</h2>
          <div className="te-options">
            {question.options.map((option) => {
              const percent = received === 0 ? 0 : Math.round((option.votes / received) * 100);
              const leading = option.votes === leadingVotes && leadingVotes > 0;
              return (
                <div className={`te-option ${leading ? "te-option--leading" : ""}`} key={option.id}>
                  <span className="te-option__bar" style={{ width: live.showTrends ? `${percent}%` : "0%" }} aria-hidden="true" />
                  <span className="te-option__letter">{option.id}</span>
                  <span className="te-option__body">
                    <strong>{option.label}</strong>
                    <span>{option.detail}</span>
                  </span>
                  <span className="te-option__count">
                    {live.showTrends ? `${option.votes} (${percent} %)` : "—"}
                    <span>{live.showTrends ? "réponses" : "tendances masquées"}</span>
                  </span>
                </div>
              );
            })}
          </div>

          <p className="te-live-status te-live-status--dark">
            <span className="te-dot" /> En direct · Émission synchronisée vers les {live.connectedCount} étudiants
          </p>

          <div className="teacher-actions">
            <button
              className="teacher-button"
              type="button"
              onClick={() => router.push(`/teachers/live/review?session=${live.sessionId}`)}
            >
              Terminer la question
            </button>
            <button className="teacher-button teacher-button--primary" type="button" onClick={next}>
              Suivante
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 12h16m-6-6 6 6-6 6" />
              </svg>
            </button>
          </div>

          <div className="te-inline-actions">
            <button
              className="te-underline-link"
              type="button"
              style={{ border: 0, background: "transparent", cursor: "pointer" }}
              onClick={() => update((current) => ({ ...current, showTrends: !current.showTrends }))}
            >
              {live.showTrends ? "Masquer les tendances" : "Afficher les tendances"}
            </button>
            <button
              className="te-underline-link"
              type="button"
              style={{ border: 0, background: "transparent", cursor: "pointer" }}
              onClick={() => update((current) => ({ ...current, secondsLeft: current.secondsLeft + 15 }))}
            >
              +15 secondes
            </button>
          </div>

          <div className="teacher-actions" style={{ marginTop: "var(--spacing-16)" }}>
            <button
              className="teacher-button teacher-button--small"
              type="button"
              onClick={() => {
                saveDemoLive(DEFAULT_LIVE);
                load();
              }}
            >
              Réinitialiser la démo live
            </button>
          </div>
        </>
      )}
    </section>
  );
}
