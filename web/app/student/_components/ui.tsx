"use client";

/** Briques d'interface de l'espace étudiant : SVG uniquement, aucun emoji. */

import Link from "next/link";
import type { ReactNode } from "react";
import type { IconKey } from "../../../lib/student";

export type StIconName =
  | IconKey
  | "user"
  | "list"
  | "search"
  | "plus"
  | "chevronRight"
  | "arrowLeft"
  | "arrowRight"
  | "clock"
  | "check"
  | "checkCircle"
  | "close"
  | "menu"
  | "settings"
  | "minus"
  | "alert"
  | "info"
  | "calendar"
  | "lock"
  | "shield"
  | "copy"
  | "bell"
  | "phone"
  | "grid"
  | "refresh"
  | "file"
  | "filter"
  | "send"
  | "logout"
  | "key"
  | "mail"
  | "target"
  | "hourglass"
  | "link";

export function StIcon({
  name,
  size = 18,
  className = "",
}: {
  name: StIconName;
  size?: number;
  className?: string;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
  };

  switch (name) {
    case "book":
      return <svg {...common}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v16H6.5A2.5 2.5 0 0 0 4 21.5V5.5Z" /><path d="M9 8h6M9 12h4" /></svg>;
    case "database":
      return <svg {...common}><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5" /><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></svg>;
    case "chart":
      return <svg {...common}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>;
    case "clock":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
    case "flag":
      return <svg {...common}><path d="M5 21V4m0 1c3-2 6 2 9 0s5 0 5 0v10s-2-2-5 0-6-2-9 0" /></svg>;
    case "user":
      return <svg {...common}><circle cx="12" cy="8" r="3.5" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></svg>;
    case "list":
      return <svg {...common}><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></svg>;
    case "search":
      return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
    case "plus":
      return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
    case "chevronRight":
      return <svg {...common}><path d="m9 5 7 7-7 7" /></svg>;
    case "arrowLeft":
      return <svg {...common}><path d="M20 12H4m0 0 6-6m-6 6 6 6" /></svg>;
    case "arrowRight":
      return <svg {...common}><path d="M4 12h16m0 0-6-6m6 6-6 6" /></svg>;
    case "check":
      return <svg {...common}><path d="m5 12 4 4L19 6" /></svg>;
    case "checkCircle":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></svg>;
    case "settings":
      return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1 1 0 0 0 .2 1.1l.1.1a2 2 0 0 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.1-.2 1 1 0 0 0-.6.9V20a2 2 0 0 1-4 0v-.1a1 1 0 0 0-.7-.9 1 1 0 0 0-1.1.2l-.1.1a2 2 0 0 1-2.8-2.8l.1-.1a1 1 0 0 0 .2-1.1 1 1 0 0 0-.9-.6H4a2 2 0 0 1 0-4h.1a1 1 0 0 0 .9-.7 1 1 0 0 0-.2-1.1l-.1-.1a2 2 0 0 1 2.8-2.8l.1.1a1 1 0 0 0 1.1.2h.1a1 1 0 0 0 .6-.9V4a2 2 0 0 1 4 0v.1a1 1 0 0 0 .6.9 1 1 0 0 0 1.1-.2l.1-.1a2 2 0 0 1 2.8 2.8l-.1.1a1 1 0 0 0-.2 1.1v.1a1 1 0 0 0 .9.6H20a2 2 0 0 1 0 4h-.1a1 1 0 0 0-.9.6Z" /></svg>;
    case "menu":
      return <svg {...common}><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
    case "close":
      return <svg {...common}><path d="M6 6l12 12M18 6 6 18" /></svg>;
    case "minus":
      return <svg {...common}><path d="M5 12h14" /></svg>;
    case "alert":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></svg>;
    case "info":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7h.01" /></svg>;
    case "calendar":
      return <svg {...common}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18" /></svg>;
    case "lock":
      return <svg {...common}><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>;
    case "shield":
      return <svg {...common}><path d="M12 3 4.5 6v5.5c0 4.5 3 8 7.5 9.5 4.5-1.5 7.5-5 7.5-9.5V6L12 3Z" /><path d="m9 12 2 2 4-4" /></svg>;
    case "copy":
      return <svg {...common}><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></svg>;
    case "bell":
      return <svg {...common}><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></svg>;
    case "phone":
      return <svg {...common}><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></svg>;
    case "grid":
      return <svg {...common}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>;
    case "refresh":
      return <svg {...common}><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" /></svg>;
    case "file":
      return <svg {...common}><path d="M6 3h8l4 4v14H6V3Z" /><path d="M14 3v5h5M9 12h6M9 16h6" /></svg>;
    case "filter":
      return <svg {...common}><path d="M4 6h16M7 12h10M10 18h4" /></svg>;
    case "send":
      return <svg {...common}><path d="m21 3-9 18-2.5-7.5L2 11l19-8Z" /><path d="m21 3-11.5 10.5" /></svg>;
    case "logout":
      return <svg {...common}><path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5" /><path d="M15 8l4 4-4 4M19 12H9" /></svg>;
    case "key":
      return <svg {...common}><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9 2 2-2 2 2 2-3 3-2-2-2 2" /></svg>;
    case "mail":
      return <svg {...common}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>;
    case "target":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" /></svg>;
    case "hourglass":
      return <svg {...common}><path d="M7 3h10M7 21h10M8 3c0 4 4 4 4 9 0-5 4-5 4-9M8 21c0-4 4-4 4-9 0 5 4 5 4 9" /></svg>;
    case "link":
      return <svg {...common}><path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1" /><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1" /></svg>;
    default:
      return <svg {...common}><circle cx="12" cy="12" r="8" /></svg>;
  }
}

export type StBadgeTone = "primary" | "success" | "error" | "warning" | "neutral" | "info" | "dark";

export function StBadge({
  children,
  tone = "neutral",
  dot = false,
  className = "",
}: {
  children: ReactNode;
  tone?: StBadgeTone;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span className={`st-badge st-badge--${tone} ${className}`.trim()}>
      {dot && <StIcon name="check" size={8} />}
      {children}
    </span>
  );
}

export function StCard({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return <section className={`st-card ${className}`.trim()} id={id}>{children}</section>;
}

export function StAvatar({
  name,
  size = "md",
  tone = "primary",
}: {
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  tone?: "primary" | "muted";
}) {
  const parts = name.trim().split(/\s+/).filter((part) => part.length > 1);
  const initials = parts.length === 0 ? "?" : (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
  return <span className={`st-avatar st-avatar--${size} st-avatar--${tone}`}>{initials}</span>;
}

export function StPageHead({
  title,
  subtitle,
  badge,
  action,
  eyebrow,
}: {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  action?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <header className="st-page-head">
      <div className="st-page-head__text">
        {eyebrow && <span className="st-eyebrow">{eyebrow}</span>}
        <div className="st-page-head__titleline">
          <h1 className="st-page-title">{title}</h1>
          {badge}
        </div>
        {subtitle && <p className="st-page-subtitle">{subtitle}</p>}
      </div>
      {action && <div className="st-page-head__action">{action}</div>}
    </header>
  );
}

export function StSectionTitle({
  children,
  icon,
  aside,
}: {
  children: ReactNode;
  icon?: StIconName;
  aside?: ReactNode;
}) {
  return (
    <div className="st-section-head">
      <h2 className="st-section-title">
        {icon && <StIcon name={icon} size={18} />}
        {children}
      </h2>
      {aside}
    </div>
  );
}

export function StNotice({
  children,
  tone = "info",
}: {
  children: ReactNode;
  tone?: "info" | "success" | "error" | "warning";
}) {
  if (children === null || children === undefined || children === "") return null;
  return (
    <p className={`st-notice st-notice--${tone}`} role="status">
      <StIcon name={tone === "error" ? "alert" : tone === "success" ? "checkCircle" : "info"} size={16} />
      <span>{children}</span>
    </p>
  );
}

export function StState({
  kind,
  title,
  description,
}: {
  kind: "loading" | "empty" | "error";
  title: string;
  description?: string;
}) {
  return (
    <div className={`st-state st-state--${kind}`} role="status">
      <span className="st-state__icon">
        <StIcon name={kind === "loading" ? "refresh" : kind === "empty" ? "search" : "alert"} size={22} />
      </span>
      <strong>{title}</strong>
      {description && <p>{description}</p>}
    </div>
  );
}

export function StField({
  label,
  hint,
  icon,
  children,
  htmlFor,
}: {
  label: string;
  hint?: ReactNode;
  icon?: StIconName;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="st-field">
      <div className="st-field__label">
        <label htmlFor={htmlFor}>{label}</label>
        {hint && <span className="st-field__hint">{hint}</span>}
      </div>
      <div className={`st-field__control ${icon ? "st-field__control--icon" : ""}`}>
        {icon && <StIcon name={icon} size={17} />}
        {children}
      </div>
    </div>
  );
}

/** Bouton lien ou bouton d'action, partagé par tous les écrans étudiants. */
export function StLinkButton({
  href,
  children,
  tone = "primary",
  className = "",
}: {
  href: string;
  children: ReactNode;
  tone?: "primary" | "dark" | "muted" | "outline";
  className?: string;
}) {
  return (
    <Link className={`st-button st-button--${tone} ${className}`.trim()} href={href}>
      {children}
    </Link>
  );
}
