"use client";
import { GenericProfilePanel } from "../../_components/GenericProfilePanel";
export default function Page() {
  return <main className="teacher-main"><div style={{marginBottom:16}}><h1 style={{margin:0}}>Profil enseignant</h1><p style={{color:'var(--color-text-muted)'}}>Gérez vos informations de compte.</p></div><GenericProfilePanel settingsHref="/teachers/settings" notificationsHref="/teachers/notifications" /></main>;
}
