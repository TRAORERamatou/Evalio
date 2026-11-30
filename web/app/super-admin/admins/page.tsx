"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import {
  demoSchools,
  makeDemoLog,
  mutateSuper,
  normalizeSchools,
  updateDemoState,
} from "../../../lib/super-admin";
import { useSuperResource } from "../_components/useSuperResource";
import {
  SaBadge,
  SaCard,
  SaField,
  SaIcon,
  SaNotice,
  SaState,
} from "../_components/ui";

/** SA-05 — Invitation sécurisée d'un administrateur d'établissement. */
export default function InviteAdminPage() {
  const { data: schools, loading, notice, refresh } = useSuperResource(
    "/super/schools",
    normalizeSchools,
    demoSchools,
  );
  const [schoolId, setSchoolId] = useState("");
  const [email, setEmail] = useState("admin2@lycee-demo.example.org");
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("schoolId");
    if (requested !== null) setSchoolId(requested);
  }, []);

  const list = schools ?? [];
  const school = list.find((item) => item.id === schoolId) ?? list[0] ?? null;

  useEffect(() => {
    if (schoolId === "" && list.length > 0) setSchoolId(list[0].id);
  }, [schoolId, list]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (school === null || email.trim() === "") {
      setError("Sélectionnez un établissement et renseignez une adresse e-mail.");
      return;
    }
    setPending(true);
    setError("");
    setFeedback("");

    const result = await mutateSuper(
      `/super/schools/${encodeURIComponent(school.id)}/admins`,
      { method: "POST", body: JSON.stringify({ email: email.trim(), role: "admin" }) },
      () => {
        updateDemoState((state) => ({
          ...state,
          schools: state.schools.map((item) =>
            item.id === school.id
              ? { ...item, quotaUsed: Math.min(item.quotaUsed + 1, item.quotaTotal) }
              : item,
          ),
          logs: [
            makeDemoLog("Invitation Établissement", "INVITATION", school.name, `Invitation administrateur envoyée à ${email.trim()}`),
            ...state.logs,
          ],
        }));
        return true;
      },
    );

    setPending(false);
    if (result.source === "demo") setError(result.notice);
    else setFeedback("Invitation envoyée. Lien à usage unique valable 7 jours.");
    refresh();
  }

  if (loading) return <SaState kind="loading" title="Préparation de l'invitation" />;
  if (school === null) {
    return <SaState kind="empty" title="Aucun établissement" description="Créez d'abord un établissement avant d'inviter un administrateur." />;
  }

  return (
    <div className="sa-page sa-page--form">
      <Link className="sa-back-link" href={`/super-admin/schools/${school.id}`}>
        <SaIcon name="arrowLeft" size={16} /> Retour à l&apos;établissement
      </Link>

      {notice !== "" && <SaNotice>Données de démonstration — {notice}</SaNotice>}
      {error !== "" && <SaNotice tone="error">{error}</SaNotice>}
      {feedback !== "" && <SaNotice tone="success">{feedback}</SaNotice>}

      <SaCard>
        <div className="sa-school-context__head">
          <SaBadge tone="primary"><SaIcon name="building" size={12} /> {school.name}</SaBadge>
          <SaBadge tone="success" dot>ACTIF</SaBadge>
        </div>
        <h1 className="sa-section-title sa-school-context__title">Établissement rattaché</h1>
        <p className="sa-page-subtitle">{school.teachers} enseignants • 1 admin en poste</p>

        <label className="sa-select-label" htmlFor="invite-school">Changer d&apos;établissement</label>
        <select
          id="invite-school"
          className="sa-select"
          value={school.id}
          onChange={(event) => setSchoolId(event.target.value)}
        >
          {list.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </select>

        <div className="sa-quota">
          <div className="sa-quota__bar"><span style={{ width: `${Math.round((school.quotaUsed / school.quotaTotal) * 100)}%` }} /></div>
          <span>Quota {school.quotaUsed}/{school.quotaTotal} admins</span>
        </div>
      </SaCard>

      <SaCard className="sa-form-card">
        <form onSubmit={onSubmit}>
          <SaField label="E-mail de l'administrateur" htmlFor="admin-email" icon="mail">
            <input
              className="sa-input"
              id="admin-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </SaField>
          <p className="sa-field-help">Une invitation sécurisée lui sera automatiquement transmise.</p>

          <div className="sa-field">
            <div className="sa-field__label"><label>Rôle attribué</label></div>
            <div className="sa-role-card">
              <span className="sa-role-card__icon"><SaIcon name="key" size={19} /></span>
              <div>
                <strong>Administrateur d&apos;établissement</strong>
                <span>Droits complets de gestion de structure et validation de relevés</span>
              </div>
              <SaIcon name="verify" size={18} />
            </div>
          </div>

          <button className="sa-button sa-button--primary sa-button--wide" type="submit" disabled={pending}>
            <SaIcon name="send" size={17} />
            {pending ? "Envoi..." : "Envoyer l'invitation"}
          </button>
        </form>
      </SaCard>

      <SaCard className="sa-info-card sa-info-card--success">
        <span className="sa-info-card__icon"><SaIcon name="clock" size={19} /></span>
        <div>
          <strong>Lien unique 7 jours</strong>
          <p>Lien à usage unique, valable 7 jours. L&apos;accès sera activé dès la définition du mot de passe.</p>
        </div>
      </SaCard>

      <SaCard className="sa-info-card">
        <span className="sa-info-card__icon"><SaIcon name="info" size={19} /></span>
        <div>
          <p>En tant que Super Admin, vous pouvez révoquer cette invitation à tout moment depuis le registre des accès.</p>
        </div>
      </SaCard>
    </div>
  );
}
