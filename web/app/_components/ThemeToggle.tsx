"use client";

import { useTheme } from "./ThemeProvider";
import type { ThemePreference } from "@/lib/theme";

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "Système" },
  { value: "light", label: "Clair" },
  { value: "dark", label: "Sombre" },
];

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { preference, setPreference } = useTheme();
  return (
    <label className={`ui-theme-toggle ${className}`.trim()}>
      <span className="ui-theme-toggle__label">Thème</span>
      <select
        className="ui-theme-toggle__select"
        value={preference}
        onChange={(e) => setPreference(e.target.value as ThemePreference)}
        aria-label="Choisir le thème"
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}
