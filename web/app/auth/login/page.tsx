"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { ApiError, apiFetch, errorMessage } from "../../../lib/api";
import { isWebRole, roleDestination, storeSession } from "../../../lib/auth";
import type { LoginResponse } from "../../../lib/types";
import { AuthIcon } from "../_components/AuthIcon";
import { NoticeDialog } from "../_components/NoticeDialog";

/** SH-02 — connexion commune aux quatre rôles, redirection selon le rôle. */
function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [notice, setNotice] = useState(false);

  useEffect(() => {
    if (searchParams.get("reason") === "session-expired") {
      setInfo("Votre session a expiré. Veuillez vous reconnecter.");
    }
  }, [searchParams]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const data = await apiFetch<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const role = data.user?.role ?? "";
      if (!isWebRole(role)) {
        setError("Ce compte n'a pas accès aux espaces web Evalio.");
        return;
      }
      storeSession(data.accessToken ?? data.token ?? "", role);
      router.push(roleDestination(role));
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 401
          ? "E-mail ou mot de passe incorrect"
          : errorMessage(caught),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <header className="auth-heading">
        <h1 className="auth-title">Content de vous revoir</h1>
        <p className="auth-subtitle">
          Accédez à votre espace d&apos;évaluation académique
        </p>
      </header>

      <section className="auth-card">
        {info !== "" && (
          <p className="auth-notice" role="status">
            <AuthIcon name="info" />
            {info}
          </p>
        )}
        {error !== "" && (
          <p className="auth-alert" role="alert">
            <AuthIcon name="alert" />
            {error}
          </p>
        )}

        <form onSubmit={onSubmit} noValidate={false}>
          <div className="auth-field">
            <label className="auth-label auth-label--upper" htmlFor="email">
              Adresse e-mail
            </label>
            <div className="auth-input-wrap">
              <AuthIcon name="at" className="auth-input-icon" />
              <input
                className="auth-input"
                id="email"
                type="email"
                autoComplete="username"
                placeholder="amina.test@example.org"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
          </div>

          <div className="auth-field">
            <div className="auth-label-row">
              <label className="auth-label auth-label--upper" htmlFor="password">
                Mot de passe
              </label>
              <button
                className="auth-text-link"
                type="button"
                onClick={() => setNotice(true)}
              >
                Mot de passe oublié ?
              </button>
            </div>
            <div className="auth-input-wrap">
              <AuthIcon name="lock" className="auth-input-icon" />
              <input
                className="auth-input"
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Votre mot de passe"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                className="auth-input-action"
                type="button"
                aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((current) => !current)}
              >
                <AuthIcon name={showPassword ? "eye-off" : "eye"} />
              </button>
            </div>
          </div>

          <button className="auth-button auth-button--primary" type="submit" disabled={pending}>
            <span>{pending ? "Connexion en cours..." : "Se connecter"}</span>
            <AuthIcon name="arrow-right" />
          </button>
        </form>
      </section>

      <nav className="auth-footer-links" aria-label="Autres accès">
        <Link className="auth-main-link" href="/register">
          Créer un compte étudiant
        </Link>
        <div className="auth-invite">
          <AuthIcon name="badge-check" />
          <p>
            Vous êtes enseignant ou administrateur ? Utilisez le lien
            d&apos;invitation reçu par e-mail.
          </p>
          <Link href="/invitation">Activer mon compte avec un token</Link>
        </div>
      </nav>

      <NoticeDialog
        open={notice}
        title="Mot de passe oublié"
        onClose={() => setNotice(false)}
      >
        La réinitialisation par e-mail n&apos;est pas encore disponible.
        Contactez votre enseignant ou votre administrateur pour récupérer
        l&apos;accès à votre compte.
      </NoticeDialog>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageContent />
    </Suspense>
  );
}
