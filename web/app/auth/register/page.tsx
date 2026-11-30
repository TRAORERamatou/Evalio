"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { apiFetch, errorMessage } from "../../../lib/api";
import { roleDestination, storeSession } from "../../../lib/auth";
import type { LoginResponse, RegisterResponse } from "../../../lib/types";
import { AuthIcon } from "../_components/AuthIcon";

type FieldName = "lastName" | "firstName" | "email" | "password";

/** SH-03 — inscription publique : l'API force le rôle `student`. */
export default function RegisterPage() {
  const router = useRouter();
  const [lastName, setLastName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [studentId, setStudentId] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<Record<FieldName, boolean>>({
    lastName: false,
    firstName: false,
    email: false,
    password: false,
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const valid: Record<FieldName, boolean> = {
    lastName: lastName.trim().length > 0,
    firstName: firstName.trim().length > 0,
    email: emailValid,
    password: password.length >= 10,
  };

  function markTouched(field: FieldName) {
    setTouched((current) => ({ ...current, [field]: true }));
  }

  function fieldState(field: FieldName): "valid" | "error" | "idle" {
    if (!touched[field]) return "idle";
    return valid[field] ? "valid" : "error";
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const allTouched: Record<FieldName, boolean> = {
      lastName: true,
      firstName: true,
      email: true,
      password: true,
    };
    setTouched(allTouched);
    setError("");
    if (Object.values(valid).some((isValid) => !isValid)) {
      setError("Vérifiez les champs signalés avant de continuer.");
      return;
    }

    setPending(true);
    try {
      const registered = await apiFetch<RegisterResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          password,
          studentId: studentId.trim() || undefined,
        }),
      });

      // L'inscription crée le compte ; on enchaîne avec une connexion pour
      // déposer une session complète avant d'entrer dans l'espace étudiant.
      let token = registered.accessToken ?? registered.token ?? "";
      try {
        const loggedIn = await apiFetch<LoginResponse>("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email: email.trim(), password }),
        });
        token = loggedIn.accessToken ?? loggedIn.token ?? token;
      } catch {
        // Le token renvoyé par /auth/register suffit si /auth/login échoue.
      }

      if (token === "") {
        setError("Compte créé. Connectez-vous pour accéder à votre espace.");
        return;
      }
      storeSession(token, "student");
      router.push(roleDestination("student"));
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <header className="auth-heading">
        <h1 className="auth-title">Créer un compte</h1>
        <p className="auth-subtitle">
          Rejoignez l&apos;espace d&apos;évaluation académique
        </p>
      </header>

      <section className="auth-card auth-card--form">
        {error !== "" && (
          <p className="auth-alert" role="alert">
            <AuthIcon name="alert" />
            {error}
          </p>
        )}

        <form onSubmit={onSubmit} noValidate>
          <div className="auth-field">
            <label className="auth-label" htmlFor="lastName">Nom</label>
            <div className={`auth-input-wrap auth-input-wrap--${fieldState("lastName")}`}>
              <input
                className="auth-input"
                id="lastName"
                autoComplete="family-name"
                placeholder="Sawadogo"
                required
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                onBlur={() => markTouched("lastName")}
                aria-invalid={fieldState("lastName") === "error"}
              />
              {fieldState("lastName") === "valid" && (
                <AuthIcon name="check" className="auth-input-valid" />
              )}
            </div>
          </div>

          <div className="auth-field">
            <label className="auth-label" htmlFor="firstName">Prénoms</label>
            <div className={`auth-input-wrap auth-input-wrap--${fieldState("firstName")}`}>
              <input
                className="auth-input"
                id="firstName"
                autoComplete="given-name"
                placeholder="Aminata"
                required
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                onBlur={() => markTouched("firstName")}
                aria-invalid={fieldState("firstName") === "error"}
              />
              {fieldState("firstName") === "valid" && (
                <AuthIcon name="check" className="auth-input-valid" />
              )}
            </div>
          </div>

          <div className="auth-field">
            <div className="auth-label-row">
              <label className="auth-label" htmlFor="register-email">E-mail</label>
              {fieldState("email") === "error" && (
                <span className="auth-error-word">Erreur</span>
              )}
            </div>
            <div className={`auth-input-wrap auth-input-wrap--${fieldState("email")}`}>
              <input
                className="auth-input"
                id="register-email"
                type="email"
                autoComplete="username"
                placeholder="amina.sawadogo@exemple.org"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                onBlur={() => markTouched("email")}
                aria-invalid={fieldState("email") === "error"}
              />
              {fieldState("email") === "valid" && (
                <AuthIcon name="check" className="auth-input-valid" />
              )}
              {fieldState("email") === "error" && (
                <AuthIcon name="alert" className="auth-input-invalid" />
              )}
            </div>
            {fieldState("email") === "error" && (
              <p className="auth-field-error">
                <AuthIcon name="alert" /> E-mail invalide
              </p>
            )}
          </div>

          <div className="auth-field">
            <label className="auth-label" htmlFor="register-password">Mot de passe</label>
            <div className={`auth-input-wrap auth-input-wrap--${fieldState("password")}`}>
              <input
                className="auth-input"
                id="register-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Votre mot de passe"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                onBlur={() => markTouched("password")}
                aria-invalid={fieldState("password") === "error"}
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
            <p className={`auth-hint ${fieldState("password") === "error" ? "auth-hint--error" : ""}`}>
              <AuthIcon name="lock" /> 10 caractères minimum
            </p>
          </div>

          <div className="auth-field">
            <label className="auth-label" htmlFor="studentId">
              Matricule <span className="auth-optional">(facultatif)</span>
            </label>
            <div className="auth-input-wrap">
              <input
                className="auth-input"
                id="studentId"
                autoComplete="off"
                placeholder="Ex. ETU-2024-98A"
                value={studentId}
                onChange={(event) => setStudentId(event.target.value)}
              />
              <AuthIcon name="id-card" className="auth-input-icon auth-input-icon--right" />
            </div>
          </div>

          <button className="auth-button auth-button--primary" type="submit" disabled={pending}>
            <span>{pending ? "Création du compte..." : "Créer mon compte"}</span>
            <AuthIcon name="arrow-right" />
          </button>
        </form>
      </section>

      <nav className="auth-footer-links" aria-label="Autres accès">
        <p className="auth-switch">
          Vous avez déjà un compte ? <Link href="/login">Se connecter</Link>
        </p>
        <div className="auth-invite">
          <AuthIcon name="badge-check" />
          <p>
            Vous êtes enseignant ou administrateur ? Utilisez le lien
            d&apos;invitation reçu par e-mail.
          </p>
          <Link href="/invitation">Activer mon compte avec un token</Link>
        </div>
      </nav>
    </>
  );
}
