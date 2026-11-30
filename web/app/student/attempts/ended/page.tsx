"use client";

/** ST-10 — Tentative terminée automatiquement après trois sorties. */

import Link from "next/link";
import { StBadge, StCard, StIcon } from "../../_components/ui";

export default function AttemptEndedPage() {
  return (
    <div className="st-fullstage">
      <div className="st-fullstage__inner">
        <div className="st-centered-hero">
          <span className="st-centered-hero__icon"><StIcon name="alert" size={32} /></span>
          <h1>Votre tentative est terminée</h1>
          <p>
            La session a été clôturée de manière automatique par le système
            d&apos;intégrité académique.
          </p>
        </div>

        <StCard className="st-ejected-card">
          <div className="st-ejected-card__head">
            <StBadge tone="error">EXCLU</StBadge>
            <span className="st-course-card__meta">Aujourd&apos;hui, 10:42</span>
          </div>
          <div className="st-ejected-box">
            Motif : vous avez quitté le devoir 3 fois. 14 réponses sur 20 conservées.
          </div>
          <div>
            <div className="st-progress-line">
              <strong>14 / 20</strong>
              <span className="st-progress-line__bar"><i style={{ width: "70%" }} /></span>
            </div>
            <span className="st-course-card__meta">RÉPONSES ENREGISTRÉES</span>
          </div>
          <div className="st-progress-line">
            <span className="st-course-card__meta">70 % sauvegardé</span>
            <span className="st-course-card__meta">Interruption anticipée</span>
          </div>
        </StCard>

        <StCard>
          <div className="st-profile-row">
            <span className="st-profile-row__label">
              <StIcon name="info" size={18} />
              <span>Contactez votre enseignant s&apos;il s&apos;agit d&apos;un appel ou d&apos;une urgence.</span>
            </span>
          </div>
          <p className="st-course-card__meta">
            Un journal d&apos;activité d&apos;évaluation a été généré pour justification pédagogique.
          </p>
        </StCard>

        <StCard>
          <div className="st-profile-row">
            <span className="st-profile-row__label">
              <StIcon name="shield" size={18} />
              <span>
                <strong>Session archivée et sécurisée</strong>
                <small>Les données partielles sont transmises au serveur d&apos;évaluation.</small>
              </span>
            </span>
          </div>
        </StCard>

        <Link className="st-button st-button--dark" href="/student/courses/course-mobile">
          Retour au cours <StIcon name="arrowRight" size={16} />
        </Link>
      </div>
    </div>
  );
}
