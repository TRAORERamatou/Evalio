"use client";
import { UserSettingsPanel } from "../../_components/UserSettingsPanel";
export default function AdminSettingsPage() {
  return <div className="ad-page"><header className="ad-page__head"><div><h1 className="ad-title">Paramètres</h1><p className="ad-subtitle">Préférences du compte administrateur.</p></div></header><UserSettingsPanel role="admin" /></div>;
}
