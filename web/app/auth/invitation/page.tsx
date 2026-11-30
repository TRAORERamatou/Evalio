"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { AuthIcon } from "../_components/AuthIcon";
import { NoticeDialog } from "../_components/NoticeDialog";

/** SH-04 — activation d'un compte enseignant/administrateur par invitation. */
export default function InvitationPage() {
  const [token, setToken] = useState("");
  const [notice, setNotice] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (token.trim() === "") return;
    setNotice(true);
  }

  return (
    <>
      <header className="auth-heading">
        <h1 className="auth-title">Bienvenue</h1>
      </header>

      <section className="auth-card">
        <div className="auth-banner">
          <AuthIcon name="badge-check" />
          <div>
            <span className="auth-banner__eyebrow">Invitation officielle</span>
            <p>
              Saisissez le token reçu par e-mail pour activer votre compte
              enseignant ou administrateur.
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit}>
          <div className="auth-field">
            <label className="auth-label" htmlFor="invitation-token">
              Token d&apos;invitation
            </label>
            <div className="auth-input-wrap">
              <AuthIcon name="key" className="auth-input-icon" />
              <input
                className="auth-input"
                id="invitation-token"
                autoComplete="off"
                placeholder="Collez le token du lien d'invitation"
                required
                value={token}
                onChange={(event) => setToken(event.target.value)}
              />
            </div>
            <p className="auth-hint">
              <AuthIcon name="lock" /> Token à usage unique, valable 7 jours
            </p>
          </div>

          <button className="auth-button auth-button--primary" type="submit">
            <span>Activer mon compte</span>
            <AuthIcon name="arrow-right" />
          </button>
        </form>
      </section>

      <nav className="auth-footer-links" aria-label="Autres accès">
        <p className="auth-switch">
          Vous avez déjà un compte ? <Link href="/login">Se connecter</Link>
        </p>
      </nav>

      <NoticeDialog
        open={notice}
        title="Activation à venir"
        onClose={() => setNotice(false)}
      >
        L&apos;acceptation des invitations n&apos;est pas encore disponible :
        l&apos;endpoint <code>POST /invitations/accept</code> reste à brancher
        côté API. Contactez votre administrateur pour finaliser votre accès.
      </NoticeDialog>
    </>
  );
}
