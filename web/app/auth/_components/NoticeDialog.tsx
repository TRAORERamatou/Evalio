"use client";

import { AuthIcon } from "./AuthIcon";

/** Dialogue d'information utilisé quand une fonctionnalité n'est pas encore branchée. */
export function NoticeDialog({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className="auth-dialog-backdrop" onClick={onClose}>
      <div
        className="auth-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          className="auth-dialog__close"
          type="button"
          aria-label="Fermer le message"
          onClick={onClose}
        >
          <AuthIcon name="close" />
        </button>
        <span className="auth-dialog__icon"><AuthIcon name="key" /></span>
        <h2 className="auth-dialog__title" id="auth-dialog-title">{title}</h2>
        <p className="auth-dialog__text">{children}</p>
        <button className="auth-button auth-button--primary" type="button" onClick={onClose}>
          Compris
        </button>
      </div>
    </div>
  );
}
