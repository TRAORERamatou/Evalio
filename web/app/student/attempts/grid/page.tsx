"use client";

/** ST-08 — Grille de navigation des 20 questions avant la remise. */

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { isStudentDemoMode, loadAnswers } from "../../../../lib/student";
import { StBadge, StCard, StIcon, StPageHead, StState } from "../../_components/ui";

const TOTAL = 20;

function GridScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNumber = Number(searchParams.get("n") ?? "12");
  const current = Number.isFinite(rawNumber) && rawNumber >= 1 && rawNumber <= TOTAL
    ? Math.trunc(rawNumber)
    : 12;
  const [answered, setAnswered] = useState<number[]>([]);

  useEffect(() => {
    const stored = loadAnswers();
    const fromStore = Object.keys(stored)
      .map((id) => Number(id.replace("q-", "")))
      .filter((value) => Number.isFinite(value));
    // La frame ST-08 montre 11 réponses déjà enregistrées ; en mode démo on
    // reproduit cet état pour rendre la légende lisible immédiatement.
    const demoDefaults = isStudentDemoMode()
      ? Array.from({ length: 11 }, (_, index) => index + 1)
      : [];
    setAnswered([...new Set([...demoDefaults, ...fromStore])]);
  }, []);

  return (
    <>
      <StPageHead
        title="Grille des questions"
        subtitle="Devoir 1 · Développement mobile"
        badge={<StBadge tone="warning"><StIcon name="clock" size={12} /> 06:30</StBadge>}
      />

      <div className="st-grid-legend">
        <span className="st-grid-legend__item"><i className="st-grid-swatch st-grid-swatch--answered" /> Répondue</span>
        <span className="st-grid-legend__item"><i className="st-grid-swatch st-grid-swatch--current" /> Actuelle</span>
        <span className="st-grid-legend__item"><i className="st-grid-swatch" /> Non répondue</span>
      </div>

      <StCard>
        <div className="st-number-grid">
          {Array.from({ length: TOTAL }, (_, index) => {
            const number = index + 1;
            const isCurrent = number === current;
            const isAnswered = answered.includes(number);
            const className = isCurrent
              ? "st-number-cell st-number-cell--current"
              : isAnswered
                ? "st-number-cell st-number-cell--answered"
                : "st-number-cell";
            return (
              <Link
                key={number}
                className={className}
                href={`/student/attempts/question?n=${number}`}
                aria-label={`Question ${number}${isCurrent ? ", actuelle" : isAnswered ? ", répondue" : ", non répondue"}`}
                aria-current={isCurrent ? "step" : undefined}
              >
                {number}
              </Link>
            );
          })}
        </div>
      </StCard>

      <div className="st-grid-actions">
        <button
          type="button"
          className="st-button st-button--primary st-button--block"
          onClick={() => router.push("/student/attempts/submitted")}
        >
          Remettre le devoir <StIcon name="arrowRight" size={16} />
        </button>
        <Link className="st-button st-button--outline st-button--block" href={`/student/attempts/question?n=${current}`}>
          <StIcon name="arrowLeft" size={16} /> Retour à la question {current}
        </Link>
      </div>
    </>
  );
}

export default function GridPage() {
  return (
    <Suspense fallback={<StState kind="loading" title="Chargement de la grille..." />}>
      <GridScreen />
    </Suspense>
  );
}
