"use client";
import { GenericProfilePanel } from "../../_components/GenericProfilePanel";
export default function Page() {
  return <div className="ad-page"><div style={{marginBottom:16}}><h1 style={{margin:0}}>Profil administrateur</h1><p style={{color:'var(--color-text-muted)'}}>Gérez vos informations de compte.</p></div><GenericProfilePanel settingsHref="/admin/settings" notificationsHref="/admin/notifications" /></div>;
}
