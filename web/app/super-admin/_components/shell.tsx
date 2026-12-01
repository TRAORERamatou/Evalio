"use client";

/** Coquille du dashboard : guard de rôle, navigation latérale et onglets mobiles. */

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ConfirmDialog } from "../../_components/ConfirmDialog";
import { ThemeToggle } from "../../_components/ThemeToggle";
import { clearSession, hasRole, storedRole, storedToken } from "../../../lib/auth";
import { SaAvatar, SaBadge, SaIcon, type IconName } from "./ui";
import { BrandLogo } from "../../_components/BrandLogo";

interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  match: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/super-admin", label: "Plateforme", icon: "chart", match: (path) => path === "/super-admin" },
  { href: "/super-admin/schools", label: "Écoles", icon: "bank", match: (path) => path.startsWith("/super-admin/schools") },
  { href: "/super-admin/users", label: "Utilisateurs", icon: "users", match: (path) => path.startsWith("/super-admin/users") },
  { href: "/super-admin/audit", label: "Sécurité", icon: "shield", match: (path) => path.startsWith("/super-admin/audit") },
  { href: "/super-admin/notifications", label: "Notifications", icon: "bell", match: (path) => path.startsWith("/super-admin/notifications") },
  { href: "/super-admin/settings", label: "Paramètres", icon: "settings", match: (path) => path.startsWith("/super-admin/settings") },
  { href: "/super-admin/profile", label: "Profil", icon: "user", match: (path) => path.startsWith("/super-admin/profile") },
];

/** Accès direct à l'invitation d'administrateur, hors barre d'onglets (frame SA-05). */
const ADMIN_LINK: NavItem = {
  href: "/super-admin/admins",
  label: "Invitation admin",
  icon: "userCheck",
  match: (path) => path.startsWith("/super-admin/admins"),
};

function contextLabel(pathname: string): string {
  if (pathname.startsWith("/super-admin/schools/new")) return "Configuration Établissement";
  if (pathname.startsWith("/super-admin/schools/")) return "Établissement";
  if (pathname.startsWith("/super-admin/schools")) return "Écoles";
  if (pathname.startsWith("/super-admin/admins")) return "Invitation Administrateur";
  if (pathname.startsWith("/super-admin/users/")) return "Détail Compte";
  if (pathname.startsWith("/super-admin/users")) return "Comptes";
  if (pathname.startsWith("/super-admin/audit")) return "Journal";
  return "Plateforme";
}

type SessionState = "checking" | "denied" | "ready";

export function SuperAdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const [session, setSession] = useState<SessionState>("checking");
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("demo") === "1";
    // Le mode démo survit aux liens internes qui ne portent pas le paramètre.
    const persisted = window.sessionStorage.getItem("evalio.superAdmin.demo") === "1";
    const demoMode = requested || persisted;
    if (requested) window.sessionStorage.setItem("evalio.superAdmin.demo", "1");
    const token = storedToken();
    const role = storedRole();
    if (demoMode) {
      setDemo(true);
      setSession("ready");
      return;
    }
    if (token !== null && hasRole(role, "super_admin")) {
      setSession("ready");
      return;
    }
    setSession("denied");
  }, []);

  function logout() {
    window.sessionStorage.removeItem("evalio.superAdmin.demo");
    clearSession();
    router.push("/login");
  }

  function leaveDemo() {
    window.sessionStorage.removeItem("evalio.superAdmin.demo");
    setDemo(false);
    setSession("denied");
  }

  if (session === "checking") {
    return <div className="sa-gate">Vérification de la session super-administrateur...</div>;
  }

  if (session === "denied") {
    return (
      <div className="sa-gate">
        <div className="sa-gate__card">
          <BrandLogo className="sa-gate__logo" width={180} height={56} priority />
          <SaBadge tone="dark">SUPER ADMIN</SaBadge>
          <h1>Espace de supervision Evalio</h1>
          <p>
            Cet espace est réservé aux comptes super-administrateurs. Connectez-vous
            avec un compte autorisé pour gérer les établissements et les accès.
          </p>
          <div className="sa-gate__actions">
            <Link className="sa-button sa-button--primary" href="/login">Se connecter</Link>
            <Link className="sa-button sa-button--muted" href="/super-admin?demo=1">Voir la démonstration</Link>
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
        href={demo ? `${item.href}?demo=1` : item.href}
        className={`sa-nav-item ${active ? "sa-nav-item--active" : ""} ${extraClass}`.trim()}
        onClick={() => setMobileOpen(false)}
        aria-current={active ? "page" : undefined}
      >
        <SaIcon name={item.icon} size={19} />
        <span>{item.label}</span>
      </Link>
    );
  }

  const nav = (
    <>
      {NAV_ITEMS.map((item) => navItem(item))}
      <Link
        href={demo ? "/super-admin?demo=1#systeme" : "/super-admin#systeme"}
        className="sa-nav-item"
      >
        <SaIcon name="database" size={19} />
        <span>Système</span>
      </Link>
    </>
  );

  return (
    <div className={`sa-shell ${demo ? "sa-shell--demo" : ""}`.trim()}>
      <aside className={`sa-sidebar ${mobileOpen ? "sa-sidebar--open" : ""}`.trim()} aria-label="Navigation super-administrateur">
        <div className="sa-sidebar__brand">
          <BrandLogo className="sa-brand__logo" width={140} height={44} />
          <span className="sa-brand__role">SUPER ADMIN</span>
        </div>
        <nav className="sa-sidebar__nav">
          {nav}
          <div className="sa-sidebar__divider" />
          {navItem(ADMIN_LINK, "sa-nav-item--sub")}
        </nav>
        <div className="sa-sidebar__foot">
          <div className="sa-sidebar__profile">
            <SaAvatar name="Super Admin" size="sm" tone="muted" />
            <div>
              <strong>Super Admin</strong>
              <span>{demo ? "Session de démonstration" : "Console plateforme"}</span>
            </div>
          </div>
          <div className="sa-sidebar__tools"><ThemeToggle /></div>
          <button type="button" className="sa-sidebar__logout" onClick={() => setConfirmLogout(true)} aria-label="Se déconnecter">
            <SaIcon name="logout" size={18} />
          </button>
          <ConfirmDialog open={confirmLogout} title="Se déconnecter ?" description="Votre session sera fermée sur cet appareil." confirmLabel="Déconnexion" danger onConfirm={logout} onCancel={() => setConfirmLogout(false)} />
        </div>
      </aside>

      {mobileOpen ? <button type="button" className="sa-mobile-overlay" aria-label="Fermer le menu" onClick={() => setMobileOpen(false)} /> : null}
      <div className="sa-content">
        <header className="sa-topbar">
          <div className="sa-topbar__context">
            <button type="button" className="sa-mobile-menu" aria-label="Ouvrir le menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen(v=>!v)}><SaIcon name="menu" size={20} /></button>
            <span className="sa-topbar__context-label">{contextLabel(pathname)}</span>
          </div>
          <div className="sa-topbar__right">
            <SaBadge tone="success" dot>En direct</SaBadge>
            <SaAvatar name="Super Admin" size="sm" tone="muted" />
          </div>
        </header>

        {demo && (
          <div className="sa-demo-banner">
            <SaIcon name="info" size={16} />
            <span>Mode démonstration : données fictives et modifications locales. Aucun identifiant réel n&apos;est utilisé.</span>
            <button type="button" className="sa-demo-banner__exit" onClick={leaveDemo}>Quitter la démo</button>
          </div>
        )}

        <main className="sa-main">{children}</main>
      </div>

      <nav className="sa-tabbar" aria-label="Onglets super-administrateur">{nav}</nav>
    </div>
  );
}
