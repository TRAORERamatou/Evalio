"use client";

/** ST-06 / ST-07 — Question à choix et réponse rédigée pendant l'épreuve. */

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  demoQuestion,
  loadAnswers,
  saveAnswer,
  type AnswerMap,
  type StoredAnswer,
} from "../../../../lib/student";
import { StBadge, StCard, StIcon, StNotice, StPageHead, StState } from "../../_components/ui";

function formatClock(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

function QuestionScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNumber = Number(searchParams.get("n") ?? "1");
  const number = Number.isFinite(rawNumber) && rawNumber >= 1 && rawNumber <= 20
    ? Math.trunc(rawNumber)
    : 1;
  const question = demoQuestion(number);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [text, setText] = useState("");
  const [remaining, setRemaining] = useState(761);

  useEffect(() => {
    setAnswers(loadAnswers());
  }, []);

  useEffect(() => {
    const storedStart = window.localStorage.getItem("evalio.student.attemptStart");
    if (storedStart !== null) {
      const start = Number(storedStart);
      const tick = () => setRemaining(Math.max(0, 1800 - Math.floor((Date.now() - start) / 1000)));
      tick();
      const interval = window.setInterval(tick, 1000);
      return () => window.clearInterval(interval);
    }
    // Valeurs des frames ST-06 (12:41) et ST-07 (08:05) quand l'épreuve n'a pas
    // été démarrée depuis cet espace.
    setRemaining(number <= 4 ? 761 : number <= 9 ? 485 : 390);
  }, [number]);

  useEffect(() => {
    setText(typeof answers[question.id] === "string" ? String(answers[question.id]) : "");
  }, [number, question.id, answers]);

  const current = answers[question.id];
  const answeredCount = Object.keys(answers).length;
  const hasAnswer = current !== undefined &&
    (Array.isArray(current) ? current.length > 0 : current.trim() !== "");

  function store(value: StoredAnswer) {
    setAnswers(saveAnswer(question.id, value));
  }

  function toggleOption(optionId: string) {
    if (question.type === "multiple") {
      const selected = Array.isArray(current) ? current : [];
      store(selected.includes(optionId)
        ? selected.filter((item) => item !== optionId)
        : [...selected, optionId]);
      return;
    }
    store([optionId]);
  }

  function goTo(next: number) {
    router.push(`/student/attempts/question?n=${next}`);
  }

  return (
    <>
      <StPageHead
        title="Épreuve en cours"
        subtitle="Devoir 1 · Développement mobile"
        badge={<StBadge tone="warning">Ne quittez pas l'application</StBadge>}
      />

      <div className="st-question-layout">
        <div className="st-question-main">
          <div className="st-question-head">
            <span className="st-question-count">{number} / 20</span>
            <div className="st-question-head__right">
              {hasAnswer ? (
                <StBadge tone="success" dot>Enregistré</StBadge>
              ) : (
                <StBadge tone="warning">1 en attente</StBadge>
              )}
              <span className="st-timer"><StIcon name="clock" size={15} /> {formatClock(remaining)}</span>
            </div>
          </div>

          <div className="st-progress" aria-label={`Question ${number} sur 20`}>
            <div className="st-progress__bar" style={{ width: `${(number / 20) * 100}%` }} />
          </div>

          <StCard className="st-question-card">
            <h2 className="st-question-title">{question.text}</h2>

            {question.type === "written" ? (
              <>
                <textarea
                  className="st-textarea"
                  maxLength={question.maxLength ?? 10000}
                  placeholder={question.placeholder ?? "Rédigez votre réponse..."}
                  value={text}
                  onChange={(event) => {
                    setText(event.target.value);
                    store(event.target.value);
                  }}
                  aria-label="Votre réponse"
                />
                <p className="st-counter">{text.length} / {question.maxLength ?? 10000}</p>
                {text.trim() === "" && (
                  <StNotice tone="warning">1 réponse non envoyée. Nouvelle tentative.</StNotice>
                )}
              </>
            ) : (
              <div className="st-options" role="group" aria-label="Réponses possibles">
                {(question.options ?? []).map((option) => {
                  const selected = Array.isArray(current)
                    ? current.includes(option.id)
                    : false;
                  return (
                    <button
                      type="button"
                      key={option.id}
                      className={`st-option ${selected ? "st-option--selected" : ""}`.trim()}
                      onClick={() => toggleOption(option.id)}
                      aria-pressed={selected}
                    >
                      <span>{option.text}</span>
                      <span className="st-option__radio" />
                    </button>
                  );
                })}
              </div>
            )}
          </StCard>

          <div className="st-question-actions">
            <button
              type="button"
              className="st-button st-button--outline"
              onClick={() => goTo(number - 1)}
              disabled={number === 1}
            >
              <StIcon name="arrowLeft" size={16} /> Précédent
            </button>
            <div className="st-question-actions__group">
              <Link
                className="st-button st-button--outline"
                href={`/student/attempts/grid?n=${number}`}
                aria-label="Voir la grille des questions"
              >
                <StIcon name="grid" size={18} />
              </Link>
              <button
                type="button"
                className="st-button st-button--primary"
                onClick={() => number < 20 ? goTo(number + 1) : router.push("/student/attempts/grid?n=20")}
              >
                {number < 20 ? "Suivant" : "Grille"} <StIcon name="arrowRight" size={16} />
              </button>
            </div>
          </div>
        </div>

        <aside className="st-question-side" aria-label="Suivi de l'épreuve">
          <div className="st-question-side__stat">
            <span><StIcon name="clock" size={15} /> Temps restant</span>
            <strong>{formatClock(remaining)}</strong>
          </div>
          <div className="st-question-side__stat">
            <span><StIcon name="checkCircle" size={15} /> Réponses enregistrées</span>
            <strong>{answeredCount} / 20</strong>
          </div>
          <div className="st-question-side__stat">
            <span><StIcon name="shield" size={15} /> Mode Avertissement</span>
            <strong>3 sorties max.</strong>
          </div>
          <StCard>
            <p className="st-course-card__meta" style={{ marginTop: 0 }}>
              Les réponses sont sauvegardées dans ce navigateur pendant la démonstration.
              Le mode Avertissement journalise chaque sortie.
            </p>
            <Link className="st-course-card__action" href="/student/attempts/warning">
              Signaler une sortie <StIcon name="chevronRight" size={14} />
            </Link>
          </StCard>
        </aside>
      </div>
    </>
  );
}

export default function QuestionPage() {
  return (
    <Suspense fallback={<StState kind="loading" title="Chargement de la question..." />}>
      <QuestionScreen />
    </Suspense>
  );
}
