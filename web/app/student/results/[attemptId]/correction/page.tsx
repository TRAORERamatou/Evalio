"use client";

/** ST-14 — Correction détaillée d'une question du devoir. */

import Link from "next/link";
import { useParams } from "next/navigation";
import { DEMO_CORRECTION, type StudentCorrection } from "../../../../../lib/student";
import { useStudentResource } from "../../../_components/useStudentResource";
import { StBadge, StCard, StIcon, StNotice, StPageHead, StState } from "../../../_components/ui";

export default function CorrectionPage() {
  const params = useParams<{ attemptId: string }>();
  const attemptId = params?.attemptId ?? "attempt-architecture";
  const { data, loading, notice } = useStudentResource<StudentCorrection>(
    `/attempts/${encodeURIComponent(attemptId)}/result`,
    DEMO_CORRECTION,
  );

  if (loading) return <StState kind="loading" title="Chargement de la correction..." />;
  const correction = data ?? DEMO_CORRECTION;

  return (
    <>
      <Link href="/student/results" className="st-course-card__action">
        <StIcon name="arrowLeft" size={16} /> Résultats du devoir
      </Link>

      <StPageHead
        title={`Correction ${correction.quizTitle} · Q${correction.questionNumber}/${correction.questionTotal}`}
        badge={<StBadge tone="success" dot>En cours de correction</StBadge>}
      />

      <StNotice tone="info">{notice}</StNotice>

      <StCard>
        <div className="st-correction-head">
          <strong>Correction du devoir · {correction.quizTitle}</strong>
          <span>{correction.points} / {correction.maxPoints} pt</span>
        </div>

        <div className="st-profile-row">
          <span className="st-profile-row__label">
            <StIcon name="target" size={18} />
            <span>{correction.type} · {correction.scale}</span>
          </span>
        </div>

        <h2 className="st-question-title" style={{ marginTop: "var(--spacing-16)" }}>
          {correction.prompt}
        </h2>

        <div className="st-options">
          {correction.options.map((option) => (
            <div
              key={option.id}
              className={`st-correction-option ${
                option.state === "incorrect"
                  ? "st-correction-option--bad"
                  : option.state === "correct"
                    ? "st-correction-option--good"
                    : ""
              }`.trim()}
            >
              <div className="st-correction-option__label">
                <span>
                  {option.state === "incorrect" && <StIcon name="close" size={16} />}
                  {option.state === "correct" && <StIcon name="check" size={16} />}
                  {option.state === "none" && <StIcon name="minus" size={16} />} {option.label}
                </span>
                <span>{option.state === "correct" ? "Réponse attendue" : option.state === "incorrect" ? "Votre réponse (Incorrecte)" : "Non retenu"}</span>
              </div>
              <p>{option.detail}</p>
            </div>
          ))}
        </div>

        <div className="st-explanation">
          <StIcon name="info" size={20} />
          <div>
            <strong>Explication pédagogique</strong>
            <p>{correction.explanation}</p>
          </div>
        </div>

        <div className="st-lesson">
          <span><StIcon name="book" size={18} /> {correction.lesson}</span>
          <StIcon name="arrowRight" size={16} />
        </div>
      </StCard>

      <div className="st-correction-nav">
        <Link className="st-button st-button--outline" href="/student/results">
          <StIcon name="arrowLeft" size={16} /> Précédent
        </Link>
        <Link className="st-button st-button--outline" href="/student/appeals/new">
          Suivant <StIcon name="arrowRight" size={16} />
        </Link>
      </div>
    </>
  );
}
