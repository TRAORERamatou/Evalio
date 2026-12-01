"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "../../_components/ConfirmDialog";
import { ThemeToggle } from "../../_components/ThemeToggle";
import { clearSession, hasRole, storedRole, storedToken } from "../../../lib/auth";

type SessionState =
  | { kind: "checking" }
  | { kind: "missing" }
  | { kind: "ready"; role: string };

/** Garde légère : le token reste dans le navigateur, aucune session serveur. */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<SessionState>({ kind: "checking" });
  const [confirmLogout, setConfirmLogout] = useState(false);

  useEffect(() => {
    const token = storedToken();
    if (!token) {
      setSession({ kind: "missing" });
      return;
    }
    // Compatibilité avec les sessions créées avant le portail : le rôle
    // manquant est interprété comme `teacher`, comme précédemment.
    const role = storedRole() ?? "teacher";
    if (!hasRole(role, "teacher")) {
      clearSession();
      setSession({ kind: "missing" });
      return;
    }
    setSession({ kind: "ready", role });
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
            <Link href="/teachers/appeals">Réclamations</Link>
            <Link href="/teachers/gradebook">Barème</Link>
            <Link href="/teachers/grade-sheets/draft">Relevés</Link>
            <Link href="/teachers/live/lobby">Direct</Link>
            <Link href="/teachers/notifications">Notifications</Link>
            <Link href="/teachers/settings">Paramètres</Link>
            <Link href="/teachers/profile">Profil</Link>
            <details className="teacher-nav-demo">
              <summary>Outils</summary>
              <div className="teacher-nav-demo__panel">
                <Link href="/teachers/courses/new">Nouveau cours</Link>
                <Link href="/teachers/courses/MD301/members">Membres du cours</Link>
                <Link href="/teachers/quizzes/devoir-1/edit">Éditeur de quiz</Link>
                <Link href="/teachers/quizzes/devoir-1/questions">Questions du quiz</Link>
                <Link href="/teachers/quizzes/devoir-1/rules">Règles & concentration</Link>
                <Link href="/teachers/quizzes/devoir-1/session">Suivi de session</Link>
                <Link href="/teachers/quizzes/devoir-1/monitor">Surveillance</Link>
                <Link href="/teachers/quizzes/devoir-1/grants">Accorder une tentative</Link>
              </div>
            </details>
            <Link href="/login">Changer de compte</Link>
            <button
              type="button"
              className="teacher-button teacher-button--small"
              onClick={() => setConfirmLogout(true)}
            >
              Déconnexion
            </button>
            <ConfirmDialog
              open={confirmLogout}
              title="Se déconnecter ?"
              description="Votre session enseignant sera fermée sur cet appareil."
              confirmLabel="Déconnexion"
              danger
              onConfirm={() => { clearSession(); setSession({ kind: "missing" }); setConfirmLogout(false); }}
              onCancel={() => setConfirmLogout(false)}
            />
            <ThemeToggle />
            <span className="teacher-badge">{session.role}</span>
          </nav>
        </div>
      </header>
      <main className="teacher-main">{children}</main>
    </div>
  );
}
