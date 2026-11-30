"use client";

/** ST-15 — Nouvelle réclamation : question verrouillée et argumentaire. */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "../../../../lib/api";
import {
  addAppeal,
  DEMO_PROFILE,
  DEMO_RESULT,
  isStudentDemoMode,
  type StudentAppeal,
} from "../../../../lib/student";
import { StBadge, StCard, StIcon, StNotice, StPageHead } from "../../_components/ui";

const MAX_LENGTH = 2000;

export default function NewAppealPage() {
  const router = useRouter();
  const [argument, setArgument] = useState("");
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const target = DEMO_RESULT.questions.find((question) => question.number === 9);

  async function submit() {
    setError("");
    if (argument.trim().length < 20) {
      setError("Argumentez en au moins 20 caractères pour permettre la relecture.");
      return;
    }
    setPending(true);
    const appeal: StudentAppeal = {
      id: `appeal-local-${Date.now()}`,
      course: "DEVOIR 1 · Q9",
      question: "Q9 Rédigée · Architecture MVVM et injection de dépendances",
      excerpt: argument.trim(),
      status: "sent",
      statusLabel: "Envoyée",
      submittedAt: "À l'instant",
      evaluator: "M. Laurent",
      step: 1,
      points: "3,5 / 5 pts",
    };

    if (!isStudentDemoMode()) {
      try {
        await apiFetch<unknown>(`/attempts/${DEMO_RESULT.attemptId}/appeals`, {
          method: "POST",
          body: JSON.stringify({ questionId: "q-9", reason: argument.trim() }),
        });
      } catch (caught) {
        addAppeal(appeal);
        setPending(false);
        router.push("/student/appeals");
        return;
      }
    }

    addAppeal(appeal);
    setPending(false);
    router.push("/student/appeals");
  }

  return (
    <>
      <Link href="/student/appeals" className="st-course-card__action">
        <StIcon name="arrowLeft" size={16} /> Mes réclamations
      </Link>

      <StPageHead
        title="Nouvelle réclamation"
        subtitle="Devoir 1 · Développement mobile"
        badge={<StBadge tone="success" dot>En cours de correction</StBadge>}
      />

      <div className="st-appeal-form">
        <div className="st-deadline-card">
          <StIcon name="clock" size={22} />
          <div>
            <strong>Période de recours active · EN COURS</strong>
            <p>Date limite : 18 déc., 23:59. Votre enseignant s&apos;engage à réexaminer votre copie sous 48 h ouvrées.</p>
          </div>
        </div>

        <StCard className="st-locked-card st-full-width">
          <div className="st-locked-card__head">
            <strong>QUESTION CONCERNÉE</strong>
            <span className="st-course-card__meta"><StIcon name="lock" size={13} /> Verrouillée</span>
          </div>
          <div className="st-profile-row">
            <span>
              <strong>Q9 Rédigée · Architecture MVVM et injection de dépendances</strong>
              <span className="st-course-card__meta">{target?.max ?? 5} pts</span>
            </span>
            <StBadge tone="warning">Partiel · 3,5 / 5 pts</StBadge>
          </div>
          <p className="st-locked-card__quote">
            « {target?.comment ?? "Bien, il manque les tests."} » — M. Laurent
          </p>
        </StCard>

        <div className="st-full-width">
          <label className="st-field__label" htmlFor="argument">
            Votre argumentation pédagogique
          </label>
          <textarea
            id="argument"
            className="st-textarea"
            maxLength={MAX_LENGTH}
            value={argument}
            onChange={(event) => setArgument(event.target.value)}
            placeholder="Ma réponse couvre les trois couches demandées. L'injection de dépendances a été détaillée au paragraphe 2 et les contrats d'interface sont respectés..."
            aria-label="Votre argumentation pédagogique"
          />
          <p className="st-counter">{argument.length} / {MAX_LENGTH}</p>
          <p className="st-code-hint">
            Soyez précis et constructif en vous référant aux critères du barème.
          </p>
        </div>

        <div className="st-upload-row st-full-width">
          <div>
            <strong><StIcon name="file" size={15} /> Joindre une capture</strong>
            <small>Format PDF, PNG, JPG (facultatif)</small>
          </div>
          <label className="st-button st-button--outline st-button--small">
            Parcourir
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              style={{ display: "none" }}
              onChange={(event) => setFileName(event.target.files?.[0]?.name ?? "")}
            />
          </label>
          {fileName !== "" && <span className="st-course-card__meta">{fileName}</span>}
        </div>

        {error !== "" && <div className="st-full-width"><StNotice tone="error">{error}</StNotice></div>}

        <div className="st-full-width">
          <button
            type="button"
            className="st-button st-button--primary st-button--block"
            onClick={() => void submit()}
            disabled={pending}
          >
            <StIcon name="send" size={16} />
            {pending ? "Envoi..." : "Envoyer la réclamation"}
          </button>
          <p className="st-results-footnote">
            Une notification de confirmation vous sera transmise par e-mail à {DEMO_PROFILE.email}.
          </p>
        </div>
      </div>
    </>
  );
}
