"use client";

/** ST-12 — Résultats du devoir après délibération et publication. */

import Link from "next/link";
import { useState } from "react";
import { DEMO_RESULT, type ResultQuestion, type StudentResult } from "../../../lib/student";
import { useStudentResource } from "../_components/useStudentResource";
import {
  StBadge,
  StCard,
  StIcon,
  StNotice,
  StPageHead,
  StState,
} from "../_components/ui";

type QuestionFilter = "all" | "incorrect";

function verdictBadge(question: ResultQuestion) {
  if (question.verdict === "correct") return <StBadge tone="success">Correct</StBadge>;
  if (question.verdict === "partial") return <StBadge tone="warning">Partiel</StBadge>;
  return <StBadge tone="error">Faux</StBadge>;
}

export default function ResultsPage() {
  const { data, loading, notice } = useStudentResource<StudentResult>(
    "/attempts/attempt-architecture/result",
    DEMO_RESULT,
  );
  const [filter, setFilter] = useState<QuestionFilter>("all");

  if (loading) return <StState kind="loading" title="Chargement des résultats..." />;
  const result = data ?? DEMO_RESULT;
  const questions = filter === "all"
    ? result.questions
    : result.questions.filter((question) => question.verdict !== "correct");

  return (
    <>
      <Link href="/student" className="st-course-card__action">
        <StIcon name="arrowLeft" size={16} /> Retour au cours
      </Link>

      <StPageHead
        title={result.quizTitle}
        subtitle={`${result.courseTitle} · Résultats`}
        badge={<StBadge tone="neutral" dot>{result.statusLabel}</StBadge>}
      />

      <StNotice tone="info">{notice}</StNotice>

      <div className="st-score-panel">
        <div className="st-score-panel__top">
          <StBadge tone="primary" dot>Note finale délibérée</StBadge>
          <span>Coeff. {result.coefficient}</span>
        </div>
        <div className="st-score-panel__value">
          <strong>{result.score.toFixed(2).replace(".", ",")} <small>/ {result.maxScore}</small></strong>
          <span className="st-grade-pill">{result.grade}</span>
        </div>
        <div className="st-score-panel__bar">
          <i style={{ width: `${(result.score / result.maxScore) * 100}%` }} />
        </div>
        <div className="st-score-panel__stats">
          <span><StIcon name="chart" size={14} /> Moyenne de la classe : {result.average} / 20</span>
          <span><StIcon name="target" size={14} /> Rang {result.rank}</span>
        </div>
      </div>

      <div className="st-appeal-banner">
        <span><StIcon name="calendar" size={18} /> Période de recours ouverte — réclamation possible jusqu&apos;au {result.appealDeadline}.</span>
        <StIcon name="chevronRight" size={16} />
      </div>

      <div className="st-filter-line">
        <h2 className="st-section-title">
          Détail des questions <StBadge tone="neutral">{result.questions.length} questions</StBadge>
        </h2>
        <select
          className="st-select"
          value={filter}
          onChange={(event) => setFilter(event.target.value as QuestionFilter)}
          aria-label="Filtrer les questions"
        >
          <option value="all">Toutes les questions</option>
          <option value="incorrect">Non réussies</option>
        </select>
      </div>

      <div className="st-question-list">
        {questions.map((question) => (
          <StCard className="st-question-result" key={question.number}>
            <div className="st-question-result__head">
              <div>
                <strong>Q{question.number} {question.type}</strong>
                <p>{question.label}</p>
              </div>
              <span className="st-question-result__points">
                {question.awarded.toFixed(1).replace(".", ",")} / {question.max}
              </span>
              {verdictBadge(question)}
            </div>
            <div className="st-question-result__body">
              {question.expected && (
                <span className="st-expected">
                  <StIcon name="info" size={14} /> Réponse attendue : {question.expected}
                </span>
              )}
              {question.comment && (
                <span className="st-comment">
                  <StIcon name="info" size={14} />
                  COMMENTAIRE DE L&apos;ÉVALUATEUR {question.evaluator} · « {question.comment} »
                </span>
              )}
            </div>
          </StCard>
        ))}
      </div>

      <div className="st-skill-card">
        <StIcon name="checkCircle" size={22} />
        <span><strong>Compétence débloquée</strong><br />{result.skill}</span>
      </div>

      <div className="st-results-actions">
        <Link className="st-button st-button--dark" href="/student/appeals/new">
          <StIcon name="flag" size={16} /> Contester une note
        </Link>
        <Link className="st-button st-button--outline" href={`/student/results/${result.attemptId}/correction`}>
          Voir la correction Q2 <StIcon name="chevronRight" size={16} />
        </Link>
      </div>
      <p className="st-results-footnote">
        Un dialogue constructif avec votre enseignant sous 48 heures ouvrées.
      </p>
    </>
  );
}
