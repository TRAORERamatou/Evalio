export const LOCALE_STORAGE_KEY = "evalio.locale";
export const LOCALES = ["fr", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

type Dict = Record<string, string>;

export const messages: Record<Locale, Dict> = {
  fr: {
    "nav.courses": "Cours",
    "nav.attempts": "Tentatives",
    "nav.results": "Résultats",
    "nav.appeals": "Réclamations",
    "nav.profile": "Profil",
    "nav.settings": "Paramètres",
    "nav.notifications": "Notifications",
    "nav.logout": "Déconnexion",
    "nav.login": "Se connecter",
    "nav.structure": "Structure",
    "nav.teachers": "Enseignants",
    "nav.grading": "Barème",
    "nav.gradeSheets": "Relevés",
    "nav.schools": "Écoles",
    "nav.users": "Utilisateurs",
    "nav.audit": "Sécurité",
    "nav.platform": "Plateforme",
    "theme.label": "Thème",
    "theme.system": "Système",
    "theme.light": "Clair",
    "theme.dark": "Sombre",
    "lang.label": "Langue",
    "lang.fr": "Français",
    "lang.en": "English",
    "common.save": "Enregistrer",
    "common.cancel": "Annuler",
    "common.confirm": "Confirmer",
    "common.loading": "Chargement...",
    "common.error": "Erreur",
    "session.expired": "Votre session a expiré. Veuillez vous reconnecter.",
    "logout.title": "Se déconnecter ?",
    "logout.desc": "Votre session sera fermée sur cet appareil.",
    "logout.confirm": "Déconnexion",
  },
  en: {
    "nav.courses": "Courses",
    "nav.attempts": "Attempts",
    "nav.results": "Results",
    "nav.appeals": "Appeals",
    "nav.profile": "Profile",
    "nav.settings": "Settings",
    "nav.notifications": "Notifications",
    "nav.logout": "Log out",
    "nav.login": "Log in",
    "nav.structure": "Structure",
    "nav.teachers": "Teachers",
    "nav.grading": "Grading scale",
    "nav.gradeSheets": "Grade sheets",
    "nav.schools": "Schools",
    "nav.users": "Users",
    "nav.audit": "Security",
    "nav.platform": "Platform",
    "theme.label": "Theme",
    "theme.system": "System",
    "theme.light": "Light",
    "theme.dark": "Dark",
    "lang.label": "Language",
    "lang.fr": "Français",
    "lang.en": "English",
    "common.save": "Save",
    "common.cancel": "Cancel",
    "common.confirm": "Confirm",
    "common.loading": "Loading...",
    "common.error": "Error",
    "session.expired": "Your session expired. Please sign in again.",
    "logout.title": "Log out?",
    "logout.desc": "Your session will be closed on this device.",
    "logout.confirm": "Log out",
  },
};

export function t(locale: Locale, key: string): string {
  return messages[locale][key] ?? messages.fr[key] ?? key;
}
