"use client";

import { useTheme } from "./ThemeProvider";
import { useI18n } from "./I18nProvider";
import type { ThemePreference } from "@/lib/theme";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { preference, setPreference } = useTheme();
  const { t } = useI18n();
  const options: { value: ThemePreference; label: string }[] = [
    { value: "system", label: t("theme.system") },
    { value: "light", label: t("theme.light") },
    { value: "dark", label: t("theme.dark") },
  ];
  return (
    <label className={`ui-theme-toggle ${className}`.trim()}>
      <span className="ui-theme-toggle__label">{t("theme.label")}</span>
      <select
        className="ui-theme-toggle__select"
        value={preference}
        onChange={(e) => setPreference(e.target.value as ThemePreference)}
        aria-label={t("theme.label")}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}
