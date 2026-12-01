"use client";

/** Coquille de l'espace étudiant : guard de rôle, navigation et mode démo. */

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ConfirmDialog } from "../../_components/ConfirmDialog";
import { ThemeToggle } from "../../_components/ThemeToggle";
import { clearSession, hasRole, storedRole, storedToken } from "../../../lib/auth";
import { DEMO_NOTICE, isStudentDemoMode, leaveStudentDemoMode } from "../../../lib/student";
import { StAvatar, StBadge, StIcon, type StIconName } from "./ui";
import { BrandLogo } from "../../_components/BrandLogo";

interface NavItem {
  href: string;
  label: string;
  icon: StIconName;
  match: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/student", label: "Cours", icon: "book", match: (path) => path === "/student" || path.startsWith("/student/courses") },
  { href: "/student/attempts", label: "Tentatives", icon: "list", match: (path) => path.startsWith("/student/attempts") },
  { href: "/student/results", label: "Résultats", icon: "chart", match: (path) => path.startsWith("/student/results") },
  { href: "/student/appeals", label: "Réclamations", icon: "flag", match: (path) => path.startsWith("/student/appeals") },
  { href: "/student/notifications", label: "Notifications", icon: "bell", match: (path) => path.startsWith("/student/notifications") },
  { href: "/student/settings", label: "Paramètres", icon: "settings", match: (path) => path.startsWith("/student/settings") },
  { href: "/student/profile", label: "Profil", icon: "user", match: (path) => path.startsWith("/student/profile") },
];

function contextLabel(pathname: string): string {
  if (pathname.startsWith("/student/attempts")) {
    if (pathname.endsWith("/rules")) return "Avant de commencer";
    if (pathname.endsWith("/question")) return "Épreuve en cours";
    if (pathname.endsWith("/grid")) return "Grille des questions";
    if (pathname.endsWith("/warning")) return "Avertissement";
    if (pathname.endsWith("/ended")) return "Tentative terminée";
    if (pathname.endsWith("/submitted")) return "Devoir remis";
    return "Mes tentatives";
  }
  if (pathname.startsWith("/student/results")) {
    if (pathname.endsWith("/not-released")) return "Résultat en attente";
    if (pathname.endsWith("/correction")) return "Correction détaillée";
    return "Résultats du devoir";
  }
  if (pathname.startsWith("/student/appeals/new")) return "Nouvelle réclamation";
  if (pathname.startsWith("/student/appeals")) return "Mes réclamations";
  if (pathname.startsWith("/student/courses/join")) return "Rejoindre un cours";
  if (pathname.startsWith("/student/courses")) return "Détail du cours";
  if (pathname.startsWith("/student/notifications")) return "Notifications";
  if (pathname.startsWith("/student/settings")) return "Paramètres";
  if (pathname.startsWith("/student/profile")) return "Profil étudiant";
  return "Mes cours";
}

type SessionState = "checking" | "denied" | "ready";

export function StudentShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const [session, setSession] = useState<SessionState>("checking");
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    const demoMode = isStudentDemoMode();
    if (demoMode) {
      setDemo(true);
      setSession("ready");
      return;
    }
    const token = storedToken();
    const role = storedRole();
    if (token !== null && hasRole(role, "student")) {
      setSession("ready");
      return;
    }
    setSession("denied");
  }, []);

  function logout() {
    leaveStudentDemoMode();
    clearSession();
    router.push("/login");
  }

  function leaveDemo() {
    leaveStudentDemoMode();
    setDemo(false);
    setSession("denied");
  }

  if (session === "checking") {
    return <div className="st-gate">Vérification de la session étudiante...</div>;
  }

  if (session === "denied") {
    return (
      <div className="st-gate">
        <div className="st-gate__card">
          <BrandLogo className="st-gate__logo" width={180} height={56} priority />
          <StBadge tone="dark">ESPACE ÉTUDIANT</StBadge>
          <h1>Content de vous revoir</h1>
          <p>
            Connectez-vous avec votre compte étudiant pour suivre vos cours,
            passer vos évaluations et consulter vos résultats. L&apos;application
            mobile reste disponible en téléchargement sur la page d&apos;accueil.
          </p>
          <div className="st-gate__actions">
            <Link className="st-button st-button--primary" href="/login">Se connecter</Link>
            <Link className="st-button st-button--muted" href="/student?demo=1">Voir la démonstration</Link>
            <Link className="st-button st-button--outline" href="/">Application mobile</Link>
          </div>
        </div>
      </div>
    );
  }

  function renderNavItem(item: NavItem, extraClass = "") {
    const active = item.match(pathname);
    return (
      <Link
        key={item.href}
        href={demo ? `${item.href}?demo=1` : item.href}
        className={`st-nav-item ${active ? "st-nav-item--active" : ""} ${extraClass}`.trim()}
        onClick={() => setMobileOpen(false)}
        aria-current={active ? "page" : undefined}
      >
        <StIcon name={item.icon} size={19} />
        <span>{item.label}</span>
      </Link>
    );
  }

  const nav = <>{NAV_ITEMS.map((item) => renderNavItem(item))}</>;

  return (
    <div className={`st-shell ${demo ? "st-shell--demo" : ""}`.trim()}>
      <aside className={`st-sidebar ${mobileOpen ? "st-sidebar--open" : ""}`.trim()} aria-label="Navigation étudiante">
        <div className="st-sidebar__brand">
          <BrandLogo className="st-brand__logo" width={140} height={44} />
          <span className="st-brand__role">ESPACE ÉTUDIANT</span>
        </div>
        <nav className="st-sidebar__nav">{nav}</nav>
        <div className="st-sidebar__foot">
          <div className="st-sidebar__profile">
            <StAvatar name="Aminata Sawadogo" size="sm" />
            <div>
              <strong>Aminata Sawadogo</strong>
              <span>{demo ? "Session de démonstration" : "Étudiante · Lycée Demo"}</span>
            </div>
          </div>
          <ThemeToggle />
          <button type="button" className="st-icon-button" onClick={() => setConfirmLogout(true)} aria-label="Se déconnecter">
            <StIcon name="logout" size={18} />
          </button>
          <ConfirmDialog open={confirmLogout} title="Se déconnecter ?" description="Votre session sera fermée sur cet appareil." confirmLabel="Déconnexion" danger onConfirm={logout} onCancel={() => setConfirmLogout(false)} />
        </div>
      </aside>

      {mobileOpen ? <button type="button" className="st-mobile-overlay" aria-label="Fermer le menu" onClick={() => setMobileOpen(false)} /> : null}
      <div className="st-content">
        <header className="st-topbar">
          <div className="st-topbar__left">
            <button type="button" className="st-mobile-menu" aria-label="Ouvrir le menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen(v=>!v)}><StIcon name="menu" size={20} /></button>
            <span className="st-topbar__context">{contextLabel(pathname)}</span>
          </div>
          <div className="st-topbar__right">
            <StBadge tone="success" dot>Session sécurisée</StBadge>
            <button type="button" className="st-icon-button" aria-label="Notifications">
              <StIcon name="bell" size={18} />
            </button>
            <StAvatar name="Aminata Sawadogo" size="sm" />
          </div>
        </header>

        {demo && (
          <div className="st-demo-banner">
            <StIcon name="info" size={16} />
            <span>{DEMO_NOTICE}</span>
            <button type="button" className="st-demo-banner__exit" onClick={leaveDemo}>Quitter la démo</button>
          </div>
        )}

        <main className="st-main" id="contenu">{children}</main>
      </div>

      <nav className="st-tabbar" aria-label="Onglets étudiants">{nav}</nav>
    </div>
  );
}
