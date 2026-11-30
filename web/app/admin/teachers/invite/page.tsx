"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { mutateAdmin, updateAdminState, type AdminTeacher } from "../../../../lib/admin";
import { adminHref, useAdminDemo } from "../../_components/shell";
import { AdBadge, AdCard, AdField, AdIcon, AdNotice } from "../../_components/ui";

const COURSES = [
  { code: "MD301 L3", label: "Marketing Digital - L3" },
  { code: "MD201 L2", label: "Algorithmique - L2" },
  { code: "DB210 L2", label: "Bases de Données - L2" },
  { code: "MK301 L3", label: "Marketing Digital - L3" },
  { code: "PC101 Tle", label: "Physique-Chimie - Terminale" },
];

/** AD-04 — Invitation à usage unique d'un enseignant. */
export default function InviteTeacherPage() {
  const demo = useAdminDemo();
  const [email, setEmail] = useState("");
  const [selected, setSelected] = useState<string[]>(["MD301 L3"]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [mode, setMode] = useState<"api" | "demo">("demo");

  function toggleCourse(code: string) {
    setSelected((current) => current.includes(code) ? current.filter((item) => item !== code) : [...current, code]);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (email.trim() === "") {
      setError("L'adresse e-mail de l'enseignant est obligatoire.");
      return;
    }
    setPending(true);
    setError("");

    const invited: AdminTeacher = {
      id: `invite-${Date.now().toString().slice(-8)}`,
      name: email.trim(),
      email: email.trim(),
      status: "pending",
      subject: "",
      assignments: selected,
      lastConnection: "",
      invitedAt: "Invitation envoyée à l'instant",
      expiresInDays: 7,
    };

    const result = await mutateAdmin<AdminTeacher>(
      "/admin/invitations",
      {
        method: "POST",
        body: JSON.stringify({ email: invited.email, assignments: selected }),
      },
      () => {
        updateAdminState((state) => ({ ...state, teachers: [...state.teachers, invited] }));
        return invited;
      },
    );

    setPending(false);
    setSentTo(invited.email);
    setMode(result.source);
  }

  return (
    <div className="ad-page ad-page--form">
      <Link className="ad-back-link" href={adminHref("/admin/teachers", demo)}>
        <AdIcon name="arrowLeft" size={16} /> Retour aux enseignants
      </Link>

      <AdCard className="ad-form-intro">
        <span className="ad-form-intro__icon"><AdIcon name="mail" size={22} /></span>
        <div>
          <span className="ad-eyebrow">NOUVELLE INVITATION</span>
          <p>Partagez l&apos;accès à vos grilles de notation et listes d&apos;étudiants en un clic.</p>
        </div>
      </AdCard>

      {error !== "" && <AdNotice tone="error">{error}</AdNotice>}
      {sentTo !== "" && (
        <AdNotice tone="success">
          Invitation envoyée à {sentTo} ({mode === "api" ? "API" : "mode démonstration"}). Lien à usage unique valable 7 jours ({selected.length} cours attribué{selected.length > 1 ? "s" : ""}).
        </AdNotice>
      )}

      <AdCard className="ad-form-card">
        <form onSubmit={onSubmit}>
          <AdField label="E-mail de l'enseignant" htmlFor="invite-email" icon="mail">
            <input
              className="ad-input"
              id="invite-email"
              type="email"
              placeholder="prenom.nom@universite.fr"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </AdField>

          <div className="ad-field">
            <div className="ad-field__label">
              <label>Cours attribués</label>
              <span className="ad-field__hint"><AdBadge tone="success">{selected.length} sélectionné{selected.length > 1 ? "s" : ""}</AdBadge></span>
            </div>
            <p className="ad-field-help">Sélectionnez un ou plusieurs groupes.</p>
            <div className="ad-course-chips" role="group" aria-label="Cours attribués">
              {COURSES.map((course) => {
                const active = selected.includes(course.code);
                return (
                  <button
                    key={course.code}
                    type="button"
                    className={`ad-course-chip ${active ? "ad-course-chip--active" : ""}`.trim()}
                    onClick={() => toggleCourse(course.code)}
                    aria-pressed={active}
                    title={course.label}
                  >
                    {active && <AdIcon name="check" size={14} />}
                    {!active && <AdIcon name="plus" size={14} />}
                    {course.code}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="ad-inline-tip"><AdIcon name="clock" size={16} /> Lien à usage unique, valable 7 jours.</p>

          <button className="ad-button ad-button--primary ad-button--wide" type="submit" disabled={pending}>
            <AdIcon name="send" size={17} /> {pending ? "Envoi..." : "Envoyer l'invitation"}
          </button>
        </form>
      </AdCard>

      {sentTo !== "" && (
        <Link className="ad-button ad-button--muted ad-button--wide" href={adminHref("/admin/teachers", demo)}>
          <AdIcon name="arrowLeft" size={16} /> Retour à la liste des enseignants
        </Link>
      )}
    </div>
  );
}
