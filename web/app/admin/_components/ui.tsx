"use client";

/** Briques d'interface de l'espace administrateur (SVG uniquement, aucun emoji). */

import type { ReactNode } from "react";

export type AdIconName =
  | "school"
  | "grid"
  | "structure"
  | "users"
  | "sliders"
  | "fileText"
  | "user"
  | "logout"
  | "arrowLeft"
  | "arrowRight"
  | "chevronRight"
  | "check"
  | "checkCircle"
  | "clock"
  | "mail"
  | "plus"
  | "edit"
  | "trash"
  | "drag"
  | "download"
  | "search"
  | "send"
  | "refresh"
  | "info"
  | "bolt"
  | "chart"
  | "close"
  | "lock"
  | "link"
  | "more"
  | "menu"
  | "settings"
  | "bell"
  | "eye"
  | "archive"
  | "book"
  | "calendar"
  | "group"
  | "sync"
  | "filter";

export function AdIcon({
  name,
  size = 18,
  className = "",
}: {
  name: AdIconName;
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
    case "school":
      return <svg {...common}><path d="M3 10 12 4l9 6" /><path d="M5 10v9M9 10v9M15 10v9M19 10v9" /><path d="M3 20h18" /></svg>;
    case "grid":
      return <svg {...common}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>;
    case "structure":
      return <svg {...common}><rect x="8" y="3" width="8" height="6" rx="1.5" /><rect x="2" y="15" width="8" height="6" rx="1.5" /><rect x="14" y="15" width="8" height="6" rx="1.5" /><path d="M12 9v3M6 15v-3h12v3" /></svg>;
    case "users":
      return <svg {...common}><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><path d="M17 5a3 3 0 0 1 0 6M18 14c2 .8 3 2.6 3 5" /></svg>;
    case "sliders":
      return <svg {...common}><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg>;
    case "fileText":
      return <svg {...common}><path d="M6 3h8l4 4v14H6V3Z" /><path d="M14 3v5h5M9 12h6M9 16h6" /></svg>;
    case "user":
      return <svg {...common}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></svg>;
    case "logout":
      return <svg {...common}><path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5" /><path d="M15 8l4 4-4 4M19 12H9" /></svg>;
    case "arrowLeft":
      return <svg {...common}><path d="M20 12H4m0 0 6-6m-6 6 6 6" /></svg>;
    case "arrowRight":
      return <svg {...common}><path d="M4 12h16m0 0-6-6m6 6-6 6" /></svg>;
    case "chevronRight":
      return <svg {...common}><path d="m9 5 7 7-7 7" /></svg>;
    case "check":
      return <svg {...common}><path d="m5 12 5 5 9-10" /></svg>;
    case "checkCircle":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></svg>;
    case "clock":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
    case "mail":
      return <svg {...common}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>;
    case "plus":
      return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
    case "edit":
      return <svg {...common}><path d="m4 20 4-1 11-11-3-3L5 16l-1 4Z" /><path d="m14 6 4 4" /></svg>;
    case "trash":
      return <svg {...common}><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14" /><path d="M10 11v6M14 11v6" /></svg>;
    case "drag":
      return <svg {...common}><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" strokeWidth="3" /></svg>;
    case "download":
      return <svg {...common}><path d="M12 3v12m0 0 4-4m-4 4-4-4" /><path d="M4 18v3h16v-3" /></svg>;
    case "search":
      return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
    case "send":
      return <svg {...common}><path d="m21 3-9 18-2.5-7.5L2 11l19-8Z" /><path d="m21 3-11.5 10.5" /></svg>;
    case "refresh":
      return <svg {...common}><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" /></svg>;
    case "info":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7h.01" /></svg>;
    case "bolt":
      return <svg {...common}><path d="M13 3 5 13h6l-1 8 8-10h-6l1-8Z" /></svg>;
    case "chart":
      return <svg {...common}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>;
    case "bell":
      return <svg {...common}><path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" /><path d="M9 17a3 3 0 0 0 6 0" /></svg>;
    case "settings":
      return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1 1 0 0 0 .2 1.1l.1.1a2 2 0 0 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.1-.2 1 1 0 0 0-.6.9V20a2 2 0 0 1-4 0v-.1a1 1 0 0 0-.7-.9 1 1 0 0 0-1.1.2l-.1.1a2 2 0 0 1-2.8-2.8l.1-.1a1 1 0 0 0 .2-1.1 1 1 0 0 0-.9-.6H4a2 2 0 0 1 0-4h.1a1 1 0 0 0 .9-.7 1 1 0 0 0-.2-1.1l-.1-.1a2 2 0 0 1 2.8-2.8l.1.1a1 1 0 0 0 1.1.2h.1a1 1 0 0 0 .6-.9V4a2 2 0 0 1 4 0v.1a1 1 0 0 0 .6.9 1 1 0 0 0 1.1-.2l.1-.1a2 2 0 0 1 2.8 2.8l-.1.1a1 1 0 0 0-.2 1.1v.1a1 1 0 0 0 .9.6H20a2 2 0 0 1 0 4h-.1a1 1 0 0 0-.9.6Z" /></svg>;
    case "close":
      return <svg {...common}><path d="M6 6l12 12M18 6 6 18" /></svg>;
    case "lock":
      return <svg {...common}><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>;
    case "link":
      return <svg {...common}><path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1" /><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1" /></svg>;
    case "menu":
      return <svg {...common}><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
    case "more":
      return <svg {...common}><circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none" /></svg>;
    case "eye":
      return <svg {...common}><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" /></svg>;
    case "archive":
      return <svg {...common}><rect x="3" y="4" width="18" height="4" rx="1" /><path d="M5 8v12h14V8M10 12h4" /></svg>;
    case "book":
      return <svg {...common}><path d="M4 4h7a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H4V4Z" /><path d="M20 4h-3a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h3V4Z" /></svg>;
    case "calendar":
      return <svg {...common}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18" /></svg>;
    case "group":
      return <svg {...common}><circle cx="9" cy="9" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5M16 14c2.5 0 5 1.7 5 5" /></svg>;
    case "sync":
      return <svg {...common}><path d="M4 12a8 8 0 0 1 13.7-5.7M20 12a8 8 0 0 1-13.7 5.7" /><path d="M18 3v4h-4M6 21v-4h4" /></svg>;
    case "filter":
      return <svg {...common}><path d="M4 6h16M7 12h10M10 18h4" /></svg>;
    default:
      return <svg {...common}><circle cx="12" cy="12" r="8" /></svg>;
  }
}

export function AdCard({
  children,
  className = "",
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return <section className={`ad-card ${className}`.trim()} id={id}>{children}</section>;
}

export type AdBadgeTone = "primary" | "success" | "error" | "warning" | "neutral" | "info" | "dark";

export function AdBadge({
  children,
  tone = "neutral",
  dot = false,
  className = "",
}: {
  children: ReactNode;
  tone?: AdBadgeTone;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span className={`ad-badge ad-badge--${tone} ${className}`.trim()}>
      {dot && <span className="ad-badge__dot" />}
      {children}
    </span>
  );
}

export function AdAvatar({
  name,
  size = "md",
  tone = "primary",
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  tone?: "primary" | "muted" | "error";
}) {
  const parts = name.trim().split(/\s+/).filter((part) => part.length > 1);
  const initials = parts.length === 0 ? "?" : (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
  return <span className={`ad-avatar ad-avatar--${size} ad-avatar--${tone}`}>{initials}</span>;
}

export function AdPageHead({
  title,
  subtitle,
  badge,
  action,
}: {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="ad-page-head">
      <div>
        <div className="ad-page-head__titleline">
          <h1 className="ad-page-title">{title}</h1>
          {badge}
        </div>
        {subtitle && <p className="ad-page-subtitle">{subtitle}</p>}
      </div>
      {action && <div className="ad-page-head__action">{action}</div>}
    </header>
  );
}

export function AdSectionTitle({
  children,
  icon,
  aside,
  eyebrow,
}: {
  children: ReactNode;
  icon?: AdIconName;
  aside?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="ad-section-head">
      <div className="ad-section-head__main">
        {eyebrow && <span className="ad-eyebrow">{eyebrow}</span>}
        <h2 className="ad-section-title">
          {icon && <AdIcon name={icon} size={18} />}
          {children}
        </h2>
      </div>
      {aside}
    </div>
  );
}

export function AdNotice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "success" | "error" }) {
  if (children === null || children === undefined || children === "") return null;
  return (
    <p className={`ad-notice ad-notice--${tone}`} role="status">
      <AdIcon name={tone === "error" ? "info" : tone === "success" ? "checkCircle" : "info"} size={15} />
      <span>{children}</span>
    </p>
  );
}

export function AdState({
  kind,
  title,
  description,
}: {
  kind: "loading" | "empty" | "error";
  title: string;
  description?: string;
}) {
  return (
    <div className={`ad-state ad-state--${kind}`} role="status">
      <span className="ad-state__icon">
        <AdIcon name={kind === "loading" ? "refresh" : kind === "empty" ? "search" : "info"} size={22} />
      </span>
      <strong>{title}</strong>
      {description && <p>{description}</p>}
    </div>
  );
}

export function AdField({
  label,
  hint,
  icon,
  children,
  optional = false,
  htmlFor,
}: {
  label: string;
  hint?: ReactNode;
  icon?: AdIconName;
  children: ReactNode;
  optional?: boolean;
  htmlFor?: string;
}) {
  return (
    <div className="ad-field">
      <div className="ad-field__label">
        <label htmlFor={htmlFor}>{label}</label>
        {optional && <span className="ad-field__optional">(facultatif)</span>}
        {hint && <span className="ad-field__hint">{hint}</span>}
      </div>
      <div className={`ad-field__control ${icon ? "ad-field__control--icon" : ""}`.trim()}>
        {icon && <AdIcon name={icon} size={17} />}
        {children}
      </div>
    </div>
  );
}

/** Bandeau sombre présent en tête des frames AD-03, AD-06 et AD-07. */
export function AdHero({
  eyebrow,
  title,
  subtitle,
  badge,
  icon,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  icon: AdIconName;
  children?: ReactNode;
}) {
  return (
    <AdCard className="ad-hero">
      <div className="ad-hero__top">
        <span className="ad-eyebrow">{eyebrow}</span>
        {badge}
      </div>
      <div className="ad-hero__main">
        <div>
          <h1 className="ad-hero__title">{title}</h1>
          {subtitle && <p className="ad-hero__subtitle">{subtitle}</p>}
        </div>
        <span className="ad-hero__icon"><AdIcon name={icon} size={26} /></span>
      </div>
      {children}
    </AdCard>
  );
}
