"use client";

/** ST-05 — Avant de commencer : consignes de surveillance et acceptation. */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { StBadge, StCard, StIcon, StPageHead } from "../../_components/ui";

const RULES: { icon: "alert" | "lock" | "phone" | "refresh" | "file"; text: string }[] = [
  { icon: "lock", text: "Plein écran obligatoire. Captures d'écran bloquées." },
  { icon: "alert", text: "La 3e sortie met fin au devoir." },
  { icon: "phone", text: "Un appel peut compter comme une sortie." },
  { icon: "refresh", text: "Une coupure réseau n'est jamais une sortie." },
  { icon: "file", text: "Réponses enregistrées au fur et à mesure." },
];

export default function AttemptRulesPage() {
  const router = useRouter();
  const [accepted, setAccepted] = useState(false);

  function start() {
    if (!accepted) return;
    window.localStorage.setItem("evalio.student.attemptStart", String(Date.now()));
    router.push("/student/attempts/question?n=1");
  }

  return (
    <>
      <Link href="/student/courses/course-mobile" className="st-course-card__action">
        <StIcon name="arrowLeft" size={16} /> Retour au cours
      </Link>

      <StPageHead
        title="Avant de commencer"
        subtitle="Devoir 1 · Développement mobile"
        badge={<StBadge tone="success" dot>Mode Avertissement</StBadge>}
      />

      <StCard className="st-rules-list">
        <h2 className="st-section-title">Consignes de surveillance</h2>
        {RULES.map((rule) => (
          <div className="st-rule-row" key={rule.text}>
            <StIcon name={rule.icon} size={18} />
            <span>{rule.text}</span>
          </div>
        ))}
        <label className="st-check-row">
          <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
          <span>J&apos;ai compris les règles</span>
        </label>
      </StCard>

      <div className="st-sticky-action">
        <button
          type="button"
          className="st-button st-button--primary"
          onClick={start}
          disabled={!accepted}
        >
          Commencer <StIcon name="arrowRight" size={16} />
        </button>
      </div>
    </>
  );
}
