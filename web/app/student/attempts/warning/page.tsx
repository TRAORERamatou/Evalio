"use client";

/** ST-09 — Dialogue d'avertissement après une sortie détectée. */

import Link from "next/link";
import { StIcon } from "../../_components/ui";

export default function AttemptWarningPage() {
  return (
    <div className="st-dialog-backdrop">
      <section className="st-dialog" role="dialog" aria-modal="true" aria-labelledby="st-warning-title">
        <span className="st-dialog__icon"><StIcon name="alert" size={32} /></span>

        <span className="st-dialog__headline">
          <span className="st-dialog__dots" aria-hidden="true"><i /><i /><i /></span>
          Avertissement 2 sur 3
        </span>

        <h2 id="st-warning-title">Vous avez quitté le devoir</h2>
        <p className="st-dialog__warning">La prochaine sortie met fin au devoir</p>
        <p className="st-dialog__body">
          Restez dans l&apos;application jusqu&apos;à la fin de votre session pour
          valider votre épreuve.
        </p>

        <div className="st-dialog__journal">
          <StIcon name="file" size={18} />
          <div>
            <strong>Journalisation de session</strong>
            <small>Sortie détectée · Écran verrouillé</small>
          </div>
        </div>

        <div className="st-dialog__actions">
          <Link className="st-button st-button--primary st-button--block" href="/student/attempts/question?n=9">
            <StIcon name="arrowLeft" size={16} /> Revenir au devoir
          </Link>
          <Link className="st-button st-button--outline st-button--block" href="/student/attempts/ended">
            Voir la tentative terminée
          </Link>
        </div>

        <p className="st-dialog__note">Session académique sécurisée · Evalio SafeGuard</p>
      </section>
    </div>
  );
}
