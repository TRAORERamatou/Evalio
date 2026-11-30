"use client";

/** ST-11 — Devoir remis avec succès, en attente de correction. */

import Link from "next/link";
import { StBadge, StCard, StIcon } from "../../_components/ui";

export default function SubmittedPage() {
  return (
    <div className="st-fullstage">
      <div className="st-fullstage__inner">
        <div className="st-centered-hero">
          <span className="st-success-ring"><StIcon name="check" size={42} /></span>
          <h1>Devoir remis</h1>
          <p>Votre soumission a été enregistrée avec succès</p>
        </div>

        <StCard>
          <div className="st-centered">
            <StBadge tone="success" dot>Succès · Remis à temps</StBadge>
          </div>
          <div className="st-score-block">
            <strong className="st-score-block__value">20 / 20</strong>
            <p>20 questions sur 20 répondues.</p>
            <div className="st-score-bars" aria-hidden="true"><i /><i /><i /><i /><i /></div>
          </div>
          <div className="st-kv">
            <div className="st-kv__row">
              <span className="st-kv__label"><StIcon name="clock" size={15} /> Horaire</span>
              <strong className="st-kv__value">10 déc. à 09:28</strong>
            </div>
            <div className="st-kv__row">
              <span className="st-kv__label"><StIcon name="target" size={15} /> Temps effectif</span>
              <strong className="st-kv__value">Durée 28 min</strong>
            </div>
            <div className="st-kv__row">
              <span className="st-kv__label"><StIcon name="checkCircle" size={15} /> Statut</span>
              <strong className="st-kv__value">Résultats publiés après correction.</strong>
            </div>
          </div>
        </StCard>

        <div className="st-waiting-card">
          <StAvatarCompact />
          <div>
            <strong>Évaluation en cours</strong>
            <p>
              Vous recevrez une notification dès que les copies seront notées et
              délibérées par votre enseignant.
            </p>
          </div>
        </div>

        <div className="st-duo-grid">
          <StCard className="st-duo-tile">
            <StIcon name="file" size={20} />
            <span><strong>Reçu officiel</strong><small>PDF signé</small></span>
          </StCard>
          <StCard className="st-duo-tile">
            <StIcon name="bell" size={20} />
            <span><strong>Rappel actif</strong><small>Par e-mail</small></span>
          </StCard>
        </div>

        <Link className="st-button st-button--primary" href="/student/courses/course-mobile">
          Retour au cours <StIcon name="arrowRight" size={16} />
        </Link>
      </div>
    </div>
  );
}

function StAvatarCompact() {
  return (
    <span className="st-avatar st-avatar--sm st-avatar--primary" aria-hidden="true">
      <StIcon name="user" size={16} />
    </span>
  );
}
