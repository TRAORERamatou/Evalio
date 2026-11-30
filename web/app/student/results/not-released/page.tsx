"use client";

/** ST-13 — Résultat en cours de correction, non encore publié. */

import Link from "next/link";
import { useState } from "react";
import { DEMO_PROFILE } from "../../../../lib/student";
import { StBadge, StCard, StIcon, StNotice, StPageHead } from "../../_components/ui";

export default function ResultNotReleasedPage() {
  const [checked, setChecked] = useState(false);

  return (
    <>
      <Link href="/student" className="st-course-card__action">
        <StIcon name="arrowLeft" size={16} /> Retour au cours
      </Link>

      <StPageHead
        title="Résultat pas encore disponible"
        badge={<StBadge tone="success" dot>En cours de correction</StBadge>}
      />

      <div className="st-centered">
        <span className="st-hourglass"><StIcon name="hourglass" size={28} /></span>
        <p>
          Votre enseignant corrige encore. Il apparaîtra ici dès sa publication.
        </p>
      </div>

      <StCard>
        <div className="st-detail-rows">
          <div className="st-detail-row">
            <span><StIcon name="file" size={15} /> Devoir</span>
            <strong>Devoir 1 · Développement mobile</strong>
          </div>
          <div className="st-detail-row">
            <span><StIcon name="user" size={15} /> Évaluateur</span>
            <strong>M. Salif Ouedraogo</strong>
          </div>
          <div className="st-detail-row">
            <span><StIcon name="calendar" size={15} /> Copie remise le</span>
            <strong>10 déc. à 09:28</strong>
          </div>
          <div className="st-detail-row">
            <span><StIcon name="file" size={15} /> Questions à réponse rédigée</span>
            <strong>1 question en relecture</strong>
          </div>
          <div className="st-detail-row">
            <span><StIcon name="clock" size={15} /> Délibération estimée</span>
            <strong>Sous 48 heures</strong>
          </div>
        </div>
      </StCard>

      <div className="st-notification-card">
        <StIcon name="bell" size={20} />
        <div>
          <strong>Notification automatique activée</strong>
          <p>Une alerte vous sera envoyée dès l&apos;affichage de votre note.</p>
        </div>
      </div>

      {checked && (
        <StNotice tone="info">
          Statut vérifié : la correction de {DEMO_PROFILE.firstName} est toujours en cours.
          Revenez plus tard ou attendez la notification.
        </StNotice>
      )}

      <div className="st-results-actions">
        <button
          type="button"
          className="st-button st-button--outline"
          onClick={() => setChecked(true)}
        >
          <StIcon name="refresh" size={16} /> Actualiser le statut
        </button>
        <Link className="st-button st-button--muted" href="/student/courses/course-mobile">
          Retour au cours
        </Link>
      </div>
    </>
  );
}
