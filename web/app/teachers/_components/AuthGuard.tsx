"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { USER_ROLE_KEY, clearSession, storedToken } from "../../../lib/api";

type SessionState =
  | { kind: "checking" }
  | { kind: "missing" }
  | { kind: "ready"; role: string };

/** Garde légère : le token reste dans le navigateur, aucune session serveur. */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<SessionState>({ kind: "checking" });

  useEffect(() => {
    const token = storedToken();
    if (!token) {
      setSession({ kind: "missing" });
      return;
    }
    setSession({
      kind: "ready",
      role: window.localStorage.getItem(USER_ROLE_KEY) ?? "teacher",
    });
  }, []);

  if (session.kind === "checking") {
    return <div className="teacher-state">Vérification de la session...</div>;
  }

  if (session.kind === "missing") {
    return (
      <div className="teacher-card">
        <h1 className="teacher-title">Espace enseignant</h1>
        <p className="teacher-subtitle">
          Connectez-vous avec un compte enseignant pour corriger les copies,
          délibérer et publier les résultats.
        </p>
        <p>
          <Link className="teacher-button teacher-button--primary" href="/login">
            Se connecter
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="teacher-shell">
      <header className="teacher-header">
        <div className="teacher-header__inner">
          <Link href="/teachers" className="teacher-brand">
            evalio<span className="teacher-brand__accent">.</span>
          </Link>
          <nav className="teacher-nav" aria-label="Navigation enseignant">
            <Link href="/teachers">Cours</Link>
            <Link href="/login">Changer de compte</Link>
            <button
              type="button"
              className="teacher-button teacher-button--small"
              onClick={() => {
                clearSession();
                setSession({ kind: "missing" });
              }}
            >
              Déconnexion
            </button>
            <span className="teacher-badge">{session.role}</span>
          </nav>
        </div>
      </header>
      <main className="teacher-main">{children}</main>
    </div>
  );
}
