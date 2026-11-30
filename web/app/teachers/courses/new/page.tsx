"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { mutateTeacherExtra } from "../../../../lib/teacher-extras";
import type { Course } from "../../../../lib/types";
import { LiveHeader } from "../../_components/TeacherExtras";

function generateCode(): string {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  let code = "";
  for (let index = 0; index < 6; index += 1) {
    code += letters[Math.floor(Math.random() * letters.length)];
  }
  return code;
}

export default function NewCoursePage() {
  const router = useRouter();
  const [title, setTitle] = useState("Développement mobile");
  const [code, setCode] = useState("MD301");
  const [description, setDescription] = useState(
    "Cours magistral et travaux pratiques portant sur l'écosystème Android moderne, l'architecture logicielle et composants interactifs.",
  );
  const [cohort, setCohort] = useState("L3 Informatique 2026");
  const [semester, setSemester] = useState("S5 - Automne");
  const [credits, setCredits] = useState("6 ECTS");
  const [secureCode, setSecureCode] = useState(true);
  const [autoEnroll, setAutoEnroll] = useState(true);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<Course | null>(null);
  const [feedback, setFeedback] = useState("");

  async function create() {
    if (title.trim() === "" || code.trim() === "") {
      setFeedback("Le titre et le code du cours sont requis.");
      return;
    }
    setSaving(true);
    setFeedback("");
    const course: Course = { id: code.trim(), title: title.trim(), code: code.trim(), description };
    try {
      const outcome = await mutateTeacherExtra<Course>(
        "/courses",
        {
          method: "POST",
          body: JSON.stringify({
            title: course.title,
            code: course.code,
            description,
            cohort,
            semester,
            credits,
            settings: { secureCode, autoEnroll },
          }),
        },
        () => course,
      );
      setCreated(outcome.value);
      setFeedback(outcome.source === "api" ? "Cours créé auprès de l'API." : "Cours créé en mode démonstration.");
    } catch (caught) {
      setFeedback(caught instanceof Error ? caught.message : "Erreur inattendue.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <LiveHeader backHref="/teachers" />
      <div className="te-live-panel te-banner--dark">
        <span className="teacher-badge teacher-badge--success">Espace Enseignant</span>
        <h1 className="teacher-title" style={{ color: "var(--color-dark-on-surface)" }}>Nouveau cours</h1>
        <p className="te-banner__note" style={{ color: "var(--color-dark-on-surface)" }}>
          Configurez votre module d&apos;enseignement et gérez l&apos;accès de vos étudiants.
        </p>
      </div>

      {feedback !== "" && <p className="teacher-alert teacher-alert--success" role="status">{feedback}</p>}
      {created && (
        <div className="teacher-card">
          <strong>{created.title} ({created.code})</strong>
          <p className="teacher-meta">Le module reste modifiable à tout moment.</p>
          <div className="teacher-actions">
            <button className="teacher-button teacher-button--small" type="button" onClick={() => router.push(`/teachers/courses/${created.id}`)}>
              Ouvrir le cours
            </button>
            <button className="teacher-button teacher-button--small" type="button" onClick={() => router.push(`/teachers/courses/${created.id}/members`)}>
              Gérer les membres
            </button>
          </div>
        </div>
      )}

      <div className="teacher-card">
        <h2 className="teacher-title" style={{ fontSize: "var(--font-size-body-lg)" }}>Informations générales</h2>
        <div className="teacher-field">
          <label className="teacher-label" htmlFor="course-title">Titre du cours *</label>
          <input className="teacher-input" id="course-title" value={title} onChange={(event) => setTitle(event.target.value)} />
        </div>
        <div className="teacher-field">
          <label className="teacher-label" htmlFor="course-code">Code cours * <span className="teacher-meta">Identifiant unique</span></label>
          <div className="teacher-actions">
            <input className="teacher-input" id="course-code" value={code} onChange={(event) => setCode(event.target.value)} />
            <button className="teacher-button teacher-button--small" type="button" onClick={() => setCode(generateCode())}>Générer</button>
          </div>
        </div>
        <div className="teacher-field">
          <label className="teacher-label" htmlFor="course-description">Description du programme</label>
          <textarea className="teacher-textarea" id="course-description" value={description} onChange={(event) => setDescription(event.target.value)} />
        </div>
      </div>

      <div className="teacher-card">
        <h2 className="teacher-title" style={{ fontSize: "var(--font-size-body-lg)" }}>Cohorte & Promotion</h2>
        <div className="teacher-field">
          <label className="teacher-label" htmlFor="cohort">Classe cible *</label>
          <select className="teacher-input" id="cohort" value={cohort} onChange={(event) => setCohort(event.target.value)}>
            <option>L3 Informatique 2026</option>
            <option>Master 1 Génie Logiciel 2026</option>
            <option>L2 Informatique 2026</option>
          </select>
          <span className="teacher-meta">Promo principale · 42 étudiants actifs</span>
        </div>
        <div className="te-stats-grid">
          <div className="teacher-field">
            <label className="teacher-label" htmlFor="semester">Semestre</label>
            <input className="teacher-input" id="semester" value={semester} onChange={(event) => setSemester(event.target.value)} />
          </div>
          <div className="teacher-field">
            <label className="teacher-label" htmlFor="credits">Crédits ECTS</label>
            <input className="teacher-input" id="credits" value={credits} onChange={(event) => setCredits(event.target.value)} />
          </div>
        </div>
      </div>

      <div className="teacher-card">
        <h2 className="teacher-title" style={{ fontSize: "var(--font-size-body-lg)" }}>Paramètres d&apos;inscription</h2>
        <div className="te-switch-row">
          <div>
            <strong>Code d&apos;accès sécurisé</strong>
            <span>Générer un code PIN requis pour rejoindre la session.</span>
          </div>
          <button className="te-switch" type="button" role="switch" aria-checked={secureCode} aria-label="Code d'accès sécurisé" onClick={() => setSecureCode(!secureCode)} />
        </div>
        <div className="te-switch-row">
          <div>
            <strong>Auto-inscriptions</strong>
            <span>Permettre aux étudiants de la cohorte d&apos;intégrer le cours sans validation manuelle.</span>
          </div>
          <button className="te-switch" type="button" role="switch" aria-checked={autoEnroll} aria-label="Auto-inscriptions" onClick={() => setAutoEnroll(!autoEnroll)} />
        </div>
      </div>

      <button className="teacher-button teacher-button--primary te-button-block" type="button" onClick={create} disabled={saving}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6" /></svg>
        {saving ? "Création..." : "Créer le cours"}
      </button>
      <p className="te-hint">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
        Les données du module restent modifiables à tout moment.
      </p>
      <div className="teacher-actions" style={{ marginTop: "var(--spacing-16)" }}>
        <Link className="teacher-button teacher-button--small" href="/teachers">Retour aux cours</Link>
      </div>
    </section>
  );
}
