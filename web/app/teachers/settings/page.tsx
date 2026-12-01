"use client";
import { UserSettingsPanel } from "../../_components/UserSettingsPanel";
export default function TeacherSettingsPage() {
  return <main className="teacher-main"><div className="teacher-page-head"><div><h1 className="teacher-title">Paramètres</h1><p className="teacher-subtitle">Préférences de compte, apparence et notifications.</p></div></div><UserSettingsPanel role="teacher" /></main>;
}
