"use client";

/** Briques d'interface du dashboard super-admin (SVG uniquement, aucun emoji). */

import type { ReactNode } from "react";

export type IconName =
  | "bank"
  | "chart"
  | "user"
  | "users"
  | "shield"
  | "database"
  | "search"
  | "filter"
  | "chevronRight"
  | "arrowLeft"
  | "arrowRight"
  | "checkCircle"
  | "dot"
  | "clock"
  | "mail"
  | "key"
  | "lock"
  | "calendar"
  | "alert"
  | "close"
  | "menu"
  | "settings"
  | "bell"
  | "plus"
  | "send"
  | "refresh"
  | "verify"
  | "building"
  | "logout"
  | "sliders"
  | "bolt"
  | "fileText"
  | "ban"
  | "link"
  | "pause"
  | "info"
  | "phone"
  | "pin"
  | "userCheck";

export function SaIcon({
  name,
  size = 18,
  className = "",
}: {
  name: IconName;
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
    case "bank":
      return <svg {...common}><path d="M3 10 12 4l9 6" /><path d="M5 10v8M9 10v8M15 10v8M19 10v8" /><path d="M3 20h18" /></svg>;
    case "chart":
      return <svg {...common}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>;
    case "user":
      return <svg {...common}><circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" /></svg>;
    case "users":
      return <svg {...common}><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><path d="M17 5a3 3 0 0 1 0 6M18 14c2 .8 3 2.6 3 5" /></svg>;
    case "shield":
      return <svg {...common}><path d="M12 3 4.5 6v5.5c0 4.5 3 8 7.5 9.5 4.5-1.5 7.5-5 7.5-9.5V6L12 3Z" /><path d="m9 12 2 2 4-4" /></svg>;
    case "database":
      return <svg {...common}><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5" /><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></svg>;
    case "search":
      return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
    case "filter":
      return <svg {...common}><path d="M4 6h16M7 12h10M10 18h4" /></svg>;
    case "chevronRight":
      return <svg {...common}><path d="m9 5 7 7-7 7" /></svg>;
    case "arrowLeft":
      return <svg {...common}><path d="M20 12H4m0 0 6-6m-6 6 6 6" /></svg>;
    case "arrowRight":
      return <svg {...common}><path d="M4 12h16m0 0-6-6m6 6-6 6" /></svg>;
    case "checkCircle":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></svg>;
    case "dot":
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true"><circle cx="12" cy="12" r="9" /></svg>;
    case "clock":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
    case "mail":
      return <svg {...common}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>;
    case "key":
      return <svg {...common}><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9 2 2-2 2 2 2-3 3-2-2-2 2" /></svg>;
    case "lock":
      return <svg {...common}><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>;
    case "calendar":
      return <svg {...common}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18" /></svg>;
    case "alert":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></svg>;
    case "menu":
      return <svg {...common}><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
    case "bell":
      return <svg {...common}><path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" /><path d="M9 17a3 3 0 0 0 6 0" /></svg>;
    case "settings":
      return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1 1 0 0 0 .2 1.1l.1.1a2 2 0 0 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.1-.2 1 1 0 0 0-.6.9V20a2 2 0 0 1-4 0v-.1a1 1 0 0 0-.7-.9 1 1 0 0 0-1.1.2l-.1.1a2 2 0 0 1-2.8-2.8l.1-.1a1 1 0 0 0 .2-1.1 1 1 0 0 0-.9-.6H4a2 2 0 0 1 0-4h.1a1 1 0 0 0 .9-.7 1 1 0 0 0-.2-1.1l-.1-.1a2 2 0 0 1 2.8-2.8l.1.1a1 1 0 0 0 1.1.2h.1a1 1 0 0 0 .6-.9V4a2 2 0 0 1 4 0v.1a1 1 0 0 0 .6.9 1 1 0 0 0 1.1-.2l.1-.1a2 2 0 0 1 2.8 2.8l-.1.1a1 1 0 0 0-.2 1.1v.1a1 1 0 0 0 .9.6H20a2 2 0 0 1 0 4h-.1a1 1 0 0 0-.9.6Z" /></svg>;
    case "close":
      return <svg {...common}><path d="M6 6l12 12M18 6 6 18" /></svg>;
    case "plus":
      return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
    case "send":
      return <svg {...common}><path d="m21 3-9 18-2.5-7.5L2 11l19-8Z" /><path d="m21 3-11.5 10.5" /></svg>;
    case "refresh":
      return <svg {...common}><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" /></svg>;
    case "verify":
      return <svg {...common}><path d="M12 3 5 6v5.5c0 4.2 2.8 7.4 7 8.5 4.2-1.1 7-4.3 7-8.5V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></svg>;
    case "building":
      return <svg {...common}><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M10 21v-3h4v3" /></svg>;
    case "logout":
      return <svg {...common}><path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5" /><path d="M15 8l4 4-4 4M19 12H9" /></svg>;
    case "sliders":
      return <svg {...common}><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg>;
    case "bolt":
      return <svg {...common}><path d="M13 3 5 13h6l-1 8 8-10h-6l1-8Z" /></svg>;
    case "fileText":
      return <svg {...common}><path d="M6 3h8l4 4v14H6V3Z" /><path d="M14 3v5h5M9 12h6M9 16h6" /></svg>;
    case "ban":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="m6 6 12 12" /></svg>;
    case "link":
      return <svg {...common}><path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1" /><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1" /></svg>;
    case "pause":
      return <svg {...common}><path d="M9 5v14M15 5v14" /></svg>;
    case "info":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7h.01" /></svg>;
    case "phone":
      return <svg {...common}><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></svg>;
    case "pin":
      return <svg {...common}><path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></svg>;
    case "userCheck":
      return <svg {...common}><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.3 2.7-6 6-6 1.2 0 2.3.3 3.2.9" /><path d="m15 17 2 2 4-4" /></svg>;
    default:
      return <svg {...common}><circle cx="12" cy="12" r="8" /></svg>;
  }
}

export function SaCard({
  children,
  className = "",
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return <section className={`sa-card ${className}`.trim()} id={id}>{children}</section>;
}

export type BadgeTone = "primary" | "success" | "error" | "warning" | "neutral" | "info" | "dark";

export function SaBadge({
  children,
  tone = "neutral",
  dot = false,
  className = "",
}: {
  children: ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span className={`sa-badge sa-badge--${tone} ${className}`.trim()}>
      {dot && <SaIcon name="dot" size={6} />}
      {children}
    </span>
  );
}

export function SaAvatar({
  name,
  size = "md",
  tone = "primary",
  verified = false,
}: {
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  tone?: "primary" | "muted" | "error";
  verified?: boolean;
}) {
  const parts = name.trim().split(/\s+/).filter((part) => part.length > 1);
  const initials = parts.length === 0
    ? "?"
    : (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
  return (
    <span className={`sa-avatar sa-avatar--${size} sa-avatar--${tone}`}>
      {initials}
      {verified && <span className="sa-avatar__check"><SaIcon name="checkCircle" size={12} /></span>}
    </span>
  );
}

export function SaPageHead({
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
    <header className="sa-page-head">
      <div>
        <div className="sa-page-head__titleline">
          <h1 className="sa-page-title">{title}</h1>
          {badge}
        </div>
        {subtitle && <p className="sa-page-subtitle">{subtitle}</p>}
      </div>
      {action && <div className="sa-page-head__action">{action}</div>}
    </header>
  );
}

export function SaSectionTitle({
  children,
  icon,
  aside,
  eyebrow,
}: {
  children: ReactNode;
  icon?: IconName;
  aside?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="sa-section-head">
      <div className="sa-section-head__main">
        {eyebrow && <span className="sa-eyebrow">{eyebrow}</span>}
        <h2 className="sa-section-title">
          {icon && <SaIcon name={icon} size={18} />}
          {children}
        </h2>
      </div>
      {aside}
    </div>
  );
}

export function SaNotice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "success" | "error" }) {
  if (children === null || children === undefined || children === "") return null;
  return (
    <p className={`sa-notice sa-notice--${tone}`} role="status">
      <SaIcon name={tone === "error" ? "alert" : tone === "success" ? "checkCircle" : "info"} size={15} />
      <span>{children}</span>
    </p>
  );
}

export function SaState({
  kind,
  title,
  description,
  onRetry,
}: {
  kind: "loading" | "empty" | "error";
  title: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className={`sa-state sa-state--${kind}`} role="status">
      <span className="sa-state__icon">
        <SaIcon name={kind === "loading" ? "refresh" : kind === "empty" ? "search" : "alert"} size={22} />
      </span>
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {onRetry && (
        <button type="button" className="sa-button sa-button--muted sa-button--small" onClick={onRetry}>
          <SaIcon name="refresh" size={14} /> Réessayer
        </button>
      )}
    </div>
  );
}

export function SaField({
  label,
  hint,
  icon,
  children,
  optional = false,
  htmlFor,
}: {
  label: string;
  hint?: ReactNode;
  icon?: IconName;
  children: ReactNode;
  optional?: boolean;
  htmlFor?: string;
}) {
  return (
    <div className="sa-field">
      <div className="sa-field__label">
        <label htmlFor={htmlFor}>{label}</label>
        {optional && <span className="sa-field__optional">(facultatif)</span>}
        {hint && <span className="sa-field__hint">{hint}</span>}
      </div>
      <div className={`sa-field__control ${icon ? "sa-field__control--icon" : ""}`}>
        {icon && <SaIcon name={icon} size={17} />}
        {children}
      </div>
    </div>
  );
}

export interface SaImpact {
  icon: IconName;
  text: string;
}

/** Dialogue de confirmation SA-09, réutilisé pour la suspension et la désactivation. */
export function SaConfirmDialog({
  open,
  title,
  meta,
  warning,
  impacts,
  confirmLabel,
  note,
  onConfirm,
  onCancel,
  busy = false,
}: {
  open: boolean;
  title: string;
  meta?: string;
  warning?: string;
  impacts: SaImpact[];
  confirmLabel: string;
  note?: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
}) {
  if (!open) return null;
  return (
    <div
      className="sa-dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="sa-dialog" role="dialog" aria-modal="true" aria-labelledby="sa-dialog-title">
        <button type="button" className="sa-dialog__close" onClick={onCancel} aria-label="Fermer le dialogue">
          <SaIcon name="close" size={17} />
        </button>
        <div className="sa-dialog__head">
          <span className="sa-dialog__icon"><SaIcon name="pause" size={19} /></span>
          <div>
            <h2 id="sa-dialog-title">{title}</h2>
            {meta && <span className="sa-dialog__meta"><SaIcon name="building" size={13} />{meta}</span>}
          </div>
        </div>
        {warning && <p className="sa-dialog__warning"><SaIcon name="alert" size={17} />{warning}</p>}
        <div className="sa-dialog__impacts">
          <span className="sa-eyebrow">IMPACT IMMÉDIAT</span>
          {impacts.map((impact) => (
            <p key={impact.text}>
              <SaIcon name={impact.icon} size={17} />
              <span>{impact.text}</span>
            </p>
          ))}
        </div>
        <div className="sa-dialog__actions">
          <button type="button" className="sa-button sa-button--danger" onClick={onConfirm} disabled={busy}>
            <SaIcon name="pause" size={16} />
            {busy ? "Traitement..." : confirmLabel}
          </button>
          <button type="button" className="sa-button sa-button--muted" onClick={onCancel} disabled={busy}>
            Annuler
          </button>
        </div>
        {note && <p className="sa-dialog__note"><SaIcon name="verify" size={14} />{note}</p>}
      </div>
    </div>
  );
}
