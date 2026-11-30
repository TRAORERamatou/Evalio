"use client";

/** ST-02 — Rejoindre un cours avec le code à 8 caractères de l'enseignant. */

import Link from "next/link";
import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { apiFetch, errorMessage } from "../../../../lib/api";
import {
  addJoinedCourse,
  DEMO_COURSES,
  DEMO_JOIN_CODES,
  DEMO_JOINABLE_COURSE,
  isStudentDemoMode,
  loadJoinedCourses,
  type StudentCourse,
} from "../../../../lib/student";
import {
  StBadge,
  StCard,
  StLinkButton,
  StIcon,
  StNotice,
  StPageHead,
} from "../../_components/ui";

const CODE_LENGTH = 8;
const INVALID_MESSAGE = "Code invalide ou cours déjà rejoint";

function cleanChar(value: string): string {
  const upper = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return upper === "" ? "" : upper[upper.length - 1];
}

export default function JoinCoursePage() {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const [digits, setDigits] = useState<string[]>(Array.from({ length: CODE_LENGTH }, () => ""));
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);

  function setDigit(index: number, value: string) {
    const char = cleanChar(value);
    setDigits((previous) => {
      const next = [...previous];
      next[index] = char;
      return next;
    });
    if (char !== "" && index < CODE_LENGTH - 1) inputs.current[index + 1]?.focus();
  }

  function onPaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (pasted === "") return;
    event.preventDefault();
    const next = Array.from({ length: CODE_LENGTH }, (_, index) => pasted[index] ?? "");
    setDigits(next);
    inputs.current[Math.min(pasted.length, CODE_LENGTH - 1)]?.focus();
  }

  function onKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && digits[index] === "" && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  }

  async function onSubmit() {
    const code = digits.join("");
    setError("");
    setSuccess("");
    if (code.length !== CODE_LENGTH) {
      setError(`Le code doit contenir ${CODE_LENGTH} caractères.`);
      return;
    }

    const known = DEMO_JOIN_CODES[code];
    const alreadyJoined = [...DEMO_COURSES, ...loadJoinedCourses()].some(
      (course) => course.code === known?.code,
    );

    if (isStudentDemoMode() || known === undefined || alreadyJoined) {
      if (known === DEMO_JOINABLE_COURSE && !alreadyJoined) {
        addJoinedCourse(DEMO_JOINABLE_COURSE);
        setSuccess(`${DEMO_JOINABLE_COURSE.title} a été ajouté à vos cours (enregistrement local de démonstration).`);
        return;
      }
      setError(INVALID_MESSAGE);
      return;
    }

    setPending(true);
    try {
      await apiFetch<unknown>("/enrollments", {
        method: "POST",
        body: JSON.stringify({ joinCode: code }),
      });
      const course: StudentCourse = {
        ...known,
        id: known.id || `course-${code}`,
      };
      addJoinedCourse(course);
      setSuccess(`${course.title} a été ajouté à vos cours.`);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Link href="/student" className="st-course-card__action">
        <StIcon name="arrowLeft" size={16} /> Retour aux cours
      </Link>

      <StPageHead title="Rejoindre un cours" eyebrow="Inscription" />

      <StCard className="st-join-panel">
        <p className="st-join-panel__lead">
          Saisissez le code à 8 caractères donné par votre enseignant.
        </p>

        <div className="st-code-row" role="group" aria-label="Code du cours">
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(element) => { inputs.current[index] = element; }}
              className={`st-code-input ${error !== "" ? "st-code-input--error" : ""}`.trim()}
              value={digit}
              onChange={(event) => setDigit(index, event.target.value)}
              onKeyDown={(event) => onKeyDown(index, event)}
              onPaste={onPaste}
              maxLength={8}
              inputMode="text"
              autoCapitalize="characters"
              aria-label={`Caractère ${index + 1} du code`}
            />
          ))}
        </div>

        <p className="st-code-hint">
          Code de test de démonstration : <strong>WEB9K4T2</strong> (nouveau cours).
          Les codes du seed (K7M2Q9XD, B4TQ8ZLM, ALG7M3PX) sont déjà rejoints.
        </p>

        {error !== "" && <StNotice tone="error">{error}</StNotice>}
        {success !== "" && <StNotice tone="success">{success}</StNotice>}

        <button
          type="button"
          className="st-button st-button--primary st-button--block"
          onClick={() => void onSubmit()}
          disabled={pending}
        >
          {pending ? "Rejoindre..." : "Rejoindre"}
        </button>

        {success !== "" && (
          <div style={{ marginTop: "var(--spacing-16)" }}>
            <StLinkButton href="/student" tone="dark">Voir mes cours</StLinkButton>
          </div>
        )}
      </StCard>

      <StCard className="st-callout">
        <StBadge tone="info"><StIcon name="info" size={12} /> Invitation</StBadge>
        <p className="st-join-panel__lead" style={{ marginTop: "var(--spacing-12)" }}>
          Un code invalide, expiré ou déjà utilisé affiche une erreur intégrée au
          formulaire. En cas de doute, demandez un nouveau code à votre enseignant.
        </p>
      </StCard>
    </>
  );
}
