"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { apiFetch, errorMessage, storeSession } from "../../lib/api";
import type { LoginResponse } from "../../lib/types";

const WEB_ROLES = ["student", "teacher", "admin", "super_admin"];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const data = await apiFetch<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (!WEB_ROLES.includes(data.user?.role)) {
        setError("Cet espace est réservé aux comptes étudiants, enseignants et administrateurs.");
        return;
      }
      storeSession(data.accessToken ?? data.token ?? "", data.user.role);
      // Chaque rôle dispose de son espace web ; les autres redirections restent inchangées.
      const destination =
        data.user.role === "student"
          ? "/student"
          : data.user.role === "super_admin"
            ? "/super-admin"
            : data.user.role === "admin"
              ? "/admin"
              : "/teachers";
      router.push(destination);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="teacher-card">
      <h1 className="teacher-title">Connexion enseignant</h1>
      <p className="teacher-subtitle">
        Le token est conservé dans ce navigateur et envoyé à l&apos;API via
        NEXT_PUBLIC_API_URL.
      </p>
      {error !== "" && (
        <p className="teacher-alert teacher-alert--error" role="alert">{error}</p>
      )}
      <form onSubmit={onSubmit}>
        <div className="teacher-field">
          <label className="teacher-label" htmlFor="email">Adresse e-mail</label>
          <input
            className="teacher-input"
            id="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="teacher-field">
          <label className="teacher-label" htmlFor="password">Mot de passe</label>
          <input
            className="teacher-input"
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        <button className="teacher-button teacher-button--primary" type="submit" disabled={pending}>
          {pending ? "Connexion..." : "Se connecter"}
        </button>
      </form>
    </div>
  );
}
