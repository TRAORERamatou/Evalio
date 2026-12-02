/** Icônes SVG du portail : aucune dépendance, aucun emoji. */

import type { ReactNode } from "react";

export type AuthIconName =
  | "at"
  | "lock"
  | "eye"
  | "eye-off"
  | "arrow-right"
  | "shield"
  | "alert"
  | "info"
  | "check"
  | "badge-check"
  | "id-card"
  | "close"
  | "key";

const paths: Record<AuthIconName, ReactNode> = {
  at: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" />
    </>
  ),
  lock: (
    <>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  "eye-off": (
    <>
      <path d="M3 3l18 18" />
      <path d="M10.6 6.2A10.5 10.5 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.6" />
      <path d="M6.2 8.2A17 17 0 0 0 2 12s3.5 6 10 6a10 10 0 0 0 4.4-1" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </>
  ),
  "arrow-right": (
    <>
      <path d="M4 12h16" />
      <path d="m14 6 6 6-6 6" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v6" />
      <path d="M12 17h.01" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8h.01" />
      <path d="M11 12h1v4h1" />
    </>
  ),
  check: <path d="m5 12 4 4 10-10" />,
  "badge-check": (
    <>
      <path d="m12 3 2.2 1.6 2.7-.2 1 2.5 2.2 1.5-.8 2.6.8 2.6-2.2 1.5-1 2.5-2.7-.2L12 21l-2.2-1.6-2.7.2-1-2.5L3.9 15.6l.8-2.6-.8-2.6 2.2-1.5 1-2.5 2.7.2L12 3Z" />
      <path d="m8.5 12 2.4 2.4 4.6-4.8" />
    </>
  ),
  "id-card": (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="9" cy="11" r="2" />
      <path d="M6 16c.8-1.3 1.8-2 3-2s2.2.7 3 2" />
      <path d="M15 10h4" />
      <path d="M15 14h4" />
    </>
  ),
  close: (
    <>
      <path d="M5 5l14 14" />
      <path d="M19 5 5 19" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="m11 12 9-9" />
      <path d="m17 6 2 2" />
    </>
  ),
};

export function AuthIcon({
  name,
  className,
}: {
  name: AuthIconName;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}
