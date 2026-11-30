"use client";

import Link from "next/link";

/** En-tête commun aux écrans de session live. */
export function LiveHeader({ backHref = "/teachers" }: { backHref?: string }) {
  return (
    <div className="te-live-topbar">
      <span className="te-live-topbar__brand">evalio<span style={{ color: "var(--color-primary)" }}>.</span></span>
      <div className="teacher-actions">
        <span className="te-live-badge"><span className="te-live-badge__dot" /> SESSION LIVE</span>
        <span className="te-avatar te-avatar--dark" aria-label="Profil enseignant">TO</span>
        <Link className="te-close-button" href={backHref} aria-label="Fermer la session">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M5 5l14 14M19 5 5 19" />
          </svg>
        </Link>
      </div>
    </div>
  );
}

/** Avis explicite lorsque les données viennent du jeu de démonstration. */
export function DemoNotice({ notice }: { notice: string }) {
  if (notice === "") return null;
  return (
    <div className="te-demo-notice" role="status">
      <strong>Mode démonstration.</strong>
      <span>{notice}</span>
    </div>
  );
}

/** QR code graphique généré à partir du PIN : aucune dépendance externe. */
export function QrCode({ value }: { value: string }) {
  const digits = value.replace(/\D/g, "") || "482917";
  const modules: Array<{ row: number; col: number }> = [];
  for (let row = 0; row < 11; row += 1) {
    for (let col = 0; col < 11; col += 1) {
      const inFinder =
        (row < 3 && col < 3) || (row < 3 && col > 7) || (row > 7 && col < 3);
      const finderFilled =
        row % 2 === 0 || col % 2 === 0 || (row === 1 && col === 1);
      const randomFilled =
        (digits.charCodeAt((row * 11 + col) % digits.length) + row * 7 + col * 3) % 5 < 2;
      if (inFinder ? finderFilled : randomFilled) modules.push({ row, col });
    }
  }
  return (
    <svg className="te-qr-code" viewBox="0 0 11 11" role="img" aria-label="QR code d'accès à la session">
      <rect x="0" y="0" width="11" height="11" fill="var(--color-surface)" />
      {modules.map((module) => (
        <rect
          key={`${module.row}-${module.col}`}
          x={module.col}
          y={module.row}
          width="1"
          height="1"
          fill="var(--color-text)"
        />
      ))}
    </svg>
  );
}
