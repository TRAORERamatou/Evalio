"use client";
import { UserSettingsPanel } from "../../_components/UserSettingsPanel";
export default function SuperAdminSettingsPage() {
  return <div className="sa-page"><header className="sa-page__head"><div><h1 className="sa-title">Paramètres</h1><p className="sa-subtitle">Préférences du compte super-administrateur.</p></div></header><UserSettingsPanel role="super_admin" /></div>;
}
