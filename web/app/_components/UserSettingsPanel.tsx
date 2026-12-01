"use client";

import { useEffect, useState } from "react";
import { ThemeToggle } from "./ThemeToggle";
import { LanguageToggle } from "./LanguageToggle";
import { useToast } from "./ToastProvider";
import { apiFetch, errorMessage, isApiUnconfigured } from "@/lib/api";

type Props = { role: "student" | "teacher" | "admin" | "super_admin" };

export function UserSettingsPanel({ role }: Props) {
  const { push } = useToast();
  const [accessibility, setAccessibility] = useState("standard");
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [inAppNotifs, setInAppNotifs] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isApiUnconfigured()) return;
    apiFetch<{ accessibility?: string; notificationPrefs?: { email?: boolean; inApp?: boolean } }>("/me/settings")
      .then((d) => {
        if (d.accessibility) setAccessibility(d.accessibility);
        if (d.notificationPrefs?.email !== undefined) setEmailNotifs(Boolean(d.notificationPrefs.email));
        if (d.notificationPrefs?.inApp !== undefined) setInAppNotifs(Boolean(d.notificationPrefs.inApp));
      })
      .catch(() => {/* endpoint peut manquer: UI reste utilisable */});
  }, []);

  async function save() {
    setSaving(true);
    try {
      if (!isApiUnconfigured()) {
        await apiFetch("/me/settings", {
          method: "PATCH",
          body: JSON.stringify({ accessibility, notificationPrefs: { email: emailNotifs, inApp: inAppNotifs } }),
        });
      }
      push("success", "Paramètres enregistrés.");
    } catch (e) {
      push("error", errorMessage(e));
    } finally { setSaving(false); }
  }

  return (
    <div className="ui-settings">
      <section className="ui-settings__section">
        <h2>Apparence & langue</h2>
        <p className="ui-settings__hint">Ces préférences sont enregistrées sur cet appareil. La synchronisation serveur sera branchée quand l’API sera disponible.</p>
        <div className="ui-settings__row"><ThemeToggle /></div>
        <div className="ui-settings__row"><LanguageToggle /></div>
      </section>

      <section className="ui-settings__section">
        <h2>Accessibilité</h2>
        <label className="ui-field">
          <span>Mode d’affichage</span>
          <select value={accessibility} onChange={(e) => setAccessibility(e.target.value)}>
            <option value="standard">Standard</option>
            <option value="high-contrast">Contraste renforcé</option>
            <option value="large-text">Texte agrandi</option>
          </select>
        </label>
      </section>

      <section className="ui-settings__section">
        <h2>Notifications</h2>
        <label className="ui-check"><input type="checkbox" checked={inAppNotifs} onChange={(e)=>setInAppNotifs(e.target.checked)} /> <span>Notifications dans l’application</span></label>
        <label className="ui-check"><input type="checkbox" checked={emailNotifs} onChange={(e)=>setEmailNotifs(e.target.checked)} /> <span>Notifications par e-mail</span></label>
        {role === "admin" || role === "super_admin" ? <p className="ui-settings__hint">Les notifications critiques de sécurité et d’administration restent actives.</p> : null}
      </section>

      {role === "admin" ? (
        <section className="ui-settings__section">
          <h2>Langue par défaut de l’établissement</h2>
          <p className="ui-settings__hint">Cette langue sera la valeur par défaut pour les comptes affiliés à l’établissement. Chaque utilisateur pourra la modifier ensuite dans ses paramètres.</p>
          <label className="ui-field">
            <span>Langue par défaut</span>
            <select defaultValue="fr" aria-label="Langue par défaut de l’établissement">
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </label>
          <p className="ui-settings__hint">Branchement API à prévoir : <code>PATCH /api/v1/admin/school/settings</code> (champ <code>defaultLanguage</code>).</p>
        </section>
      ) : null}

      <div className="ui-settings__actions">
        <button type="button" className="ui-btn ui-btn--primary" onClick={() => void save()} disabled={saving}>
          {saving ? "Enregistrement..." : "Enregistrer les paramètres"}
        </button>
      </div>
    </div>
  );
}
