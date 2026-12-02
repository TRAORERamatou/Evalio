"use client";
import { UserSettingsPanel } from "../../_components/UserSettingsPanel";
export default function StudentSettingsPage() {
  return <div className="st-page"><header className="st-page__head"><div><h1 className="st-title">Paramètres</h1><p className="st-subtitle">Gérez vos préférences de compte, d’apparence et de notifications.</p></div></header><UserSettingsPanel role="student" /></div>;
}
