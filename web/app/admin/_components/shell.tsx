"use client";

/** Coquille de l'espace administrateur : guard de rôle, navigation et mode démo. */

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ConfirmDialog } from "../../_components/ConfirmDialog";
import { ThemeToggle } from "../../_components/ThemeToggle";
import { clearSession, hasRole, storedRole, storedToken } from "../../../lib/auth";
import { AdAvatar, AdBadge, AdIcon, type AdIconName } from "./ui";
import { BrandLogo } from "../../_components/BrandLogo";

interface NavItem {
  href: string;
  label: string;
  icon: AdIconName;
  match: (pathname: string) => boolean;
}

/** Les cinq onglets correspondent à la barre inférieure des frames AD-05/06/07. */
const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Lycée", icon: "school", match: (path) => path === "/admin" },
  { href: "/admin/structure", label: "Structure", icon: "structure", match: (path) => path.startsWith("/admin/structure") || path.startsWith("/admin/classes") },
  { href: "/admin/teachers", label: "Enseignants", icon: "users", match: (path) => path.startsWith("/admin/teachers") },
  { href: "/admin/grading-scale", label: "Barème", icon: "sliders", match: (path) => path.startsWith("/admin/grading-scale") },
  { href: "/admin/grade-sheets", label: "Relevés", icon: "fileText", match: (path) => path.startsWith("/admin/grade-sheets") },
  { href: "/admin/notifications", label: "Notifications", icon: "bell", match: (path) => path.startsWith("/admin/notifications") },
  { href: "/admin/settings", label: "Paramètres", icon: "settings", match: (path) => path.startsWith("/admin/settings") },
  { href: "/admin/profile", label: "Profil", icon: "user", match: (path) => path.startsWith("/admin/profile") },
];

function contextLabel(pathname: string): string {
  if (pathname.startsWith("/admin/classes/new")) return "Nouvelle classe";
  if (pathname.startsWith("/admin/teachers/invite")) return "Inviter un enseignant";
  if (pathname.startsWith("/admin/teachers")) return "Enseignants";
  if (pathname.startsWith("/admin/structure")) return "Structure";
  if (pathname.startsWith("/admin/grading-scale")) return "Barème Config";
  if (pathname.startsWith("/admin/grade-sheets")) return "Relevés Reçus";
  if (pathname.startsWith("/admin/notifications")) return "Notifications";
  if (pathname.startsWith("/admin/settings")) return "Paramètres";
  if (pathname.startsWith("/admin/profile")) return "Profil";
  return "Vue d'ensemble";
}

type SessionState = "checking" | "denied" | "ready";

/** Indique si la démonstration est active, y compris après un lien interne. */
export function useAdminDemo(): boolean {
  const [demo, setDemo] = useState(false);
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("demo") === "1";
    const persisted = window.sessionStorage.getItem("evalio.admin.demo") === "1";
    if (requested || persisted) {
      if (requested) window.sessionStorage.setItem("evalio.admin.demo", "1");
      setDemo(true);
    }
  }, []);
  return demo;
}

/** Construit un lien interne en conservant le mode démonstration. */
export function adminHref(path: string, demo: boolean): string {
  if (!demo) return path;
  return `${path}${path.includes("?") ? "&" : "?"}demo=1`;
}

export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const [session, setSession] = useState<SessionState>("checking");
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("demo") === "1";
    // Le mode démo survit aux liens internes qui ne portent pas le paramètre.
    const persisted = window.sessionStorage.getItem("evalio.admin.demo") === "1";
    const demoMode = requested || persisted;
    if (requested) window.sessionStorage.setItem("evalio.admin.demo", "1");
    const token = storedToken();
    const role = storedRole();
    if (demoMode) {
      setDemo(true);
      setSession("ready");
      return;
    }
    if (token !== null && hasRole(role, "admin")) {
      setSession("ready");
      return;
    }
    setSession("denied");
  }, []);

  function logout() {
    window.sessionStorage.removeItem("evalio.admin.demo");
    clearSession();
    router.push("/login");
  }

  function leaveDemo() {
    window.sessionStorage.removeItem("evalio.admin.demo");
    setDemo(false);
    setSession("denied");
  }

  if (session === "checking") {
    return <div className="ad-gate">Vérification de la session administrateur...</div>;
  }

  if (session === "denied") {
    return (
      <div className="ad-gate">
        <div className="ad-gate__card">
          <BrandLogo className="ad-gate__logo" width={180} height={56} priority />
          <AdBadge tone="dark">ADMIN</AdBadge>
          <h1>Espace établissement Evalio</h1>
          <p>
            Cet espace est réservé à l&apos;administrateur du Lycée Demo.
            Connectez-vous avec un compte administrateur pour gérer les classes,
            les enseignants et les relevés.
          </p>
          <div className="ad-gate__actions">
            <Link className="ad-button ad-button--primary" href="/login">Se connecter</Link>
            <Link className="ad-button ad-button--muted" href="/admin?demo=1">Voir la démonstration</Link>
          </div>
        </div>
      </div>
    );
  }

  function navItem(item: NavItem, extraClass = "") {
    const active = item.match(pathname);
    return (
      <Link
        key={item.href}
        href={adminHref(item.href, demo)}
        className={`ad-nav-item ${active ? "ad-nav-item--active" : ""} ${extraClass}`.trim()}
        onClick={() => setMobileOpen(false)}
        aria-current={active ? "page" : undefined}
      >
        <AdIcon name={item.icon} size={19} />
        <span>{item.label}</span>
      </Link>
    );
  }

  const nav = NAV_ITEMS.map((item) => navItem(item));

  return (
    <div className={`ad-shell ${demo ? "ad-shell--demo" : ""}`.trim()}>
      <aside className={`ad-sidebar ${mobileOpen ? "ad-sidebar--open" : ""}`.trim()} aria-label="Navigation administrateur">
        <div className="ad-sidebar__brand">
          <BrandLogo className="ad-brand__logo" width={140} height={44} />
          <span className="ad-brand__role">ADMIN</span>
        </div>
        <nav className="ad-sidebar__nav">{nav}</nav>
        <div className="ad-sidebar__foot">
          <div className="ad-sidebar__profile">
            <AdAvatar name="Direction Académique" size="sm" tone="muted" />
            <div>
              <strong>Lycée Demo</strong>
              <span>{demo ? "Session de démonstration" : "Administration"}</span>
            </div>
          </div>
          <div className="ad-sidebar__tools"><ThemeToggle /></div>
          <button type="button" className="ad-sidebar__logout" onClick={() => setConfirmLogout(true)} aria-label="Se déconnecter">
            <AdIcon name="logout" size={18} />
          </button>
          <ConfirmDialog open={confirmLogout} title="Se déconnecter ?" description="Votre session sera fermée sur cet appareil." confirmLabel="Déconnexion" danger onConfirm={logout} onCancel={() => setConfirmLogout(false)} />
        </div>
      </aside>

      {mobileOpen ? <button type="button" className="ad-mobile-overlay" aria-label="Fermer le menu" onClick={() => setMobileOpen(false)} /> : null}
      <div className="ad-content">
        <header className="ad-topbar">
          <div className="ad-topbar__brand">
            <button type="button" className="ad-mobile-menu" aria-label="Ouvrir le menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen(v=>!v)}><AdIcon name="menu" size={20} /></button>
            <BrandLogo className="ad-topbar__logo" width={120} height={38} />
            <span className="ad-topbar__role">ADMIN</span>
          </div>
          <span className="ad-topbar__context">{contextLabel(pathname)}</span>
          <span className="ad-topbar__account" aria-label="Compte administrateur">
            <AdIcon name="user" size={17} />
          </span>
        </header>

        {demo && (
          <div className="ad-demo-banner">
            <AdIcon name="info" size={16} />
            <span>Mode démonstration : données fictives et modifications locales. Aucun identifiant réel n&apos;est utilisé.</span>
            <button type="button" className="ad-demo-banner__exit" onClick={leaveDemo}>Quitter la démo</button>
          </div>
        )}

        <main className="ad-main">{children}</main>
      </div>

      <nav className="ad-tabbar" aria-label="Onglets administrateur">{nav}</nav>
    </div>
  );
}
