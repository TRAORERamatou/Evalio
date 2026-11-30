/**
 * Session et contrôle d'accès du portail web Evalio.
 *
 * Le token reste dans le navigateur (localStorage) : aucun secret n'est envoyé
 * au serveur Next.js. Ce module est la source unique des rôles web et de leur
 * destination, afin que le portail et les quatre espaces partagent la même
 * règle de redirection.
 */

export const ACCESS_TOKEN_KEY = "evalio.accessToken";
export const USER_ROLE_KEY = "evalio.userRole";

/** Rôles disposant d'un espace web. L'inscription publique force `student`. */
export const WEB_ROLES = ["student", "teacher", "admin", "super_admin"] as const;

export type WebRole = (typeof WEB_ROLES)[number];

const ROLE_DESTINATIONS: Record<WebRole, string> = {
  student: "/student",
  teacher: "/teachers",
  admin: "/admin",
  super_admin: "/super-admin",
};

/** Vérifie qu'une valeur renvoyée par l'API correspond à un rôle web connu. */
export function isWebRole(role: unknown): role is WebRole {
  return typeof role === "string" && (WEB_ROLES as readonly string[]).includes(role);
}

/** Destination post-connexion d'un rôle ; `/login` pour un rôle inattendu. */
export function roleDestination(role: string): string {
  return isWebRole(role) ? ROLE_DESTINATIONS[role] : "/login";
}

/** `hasRole(role, "admin")` ou `hasRole(role, ["admin", "super_admin"])`. */
export function hasRole(
  role: string | null | undefined,
  allowed: WebRole | readonly WebRole[],
): boolean {
  if (!isWebRole(role)) return false;
  return typeof allowed === "string" ? role === allowed : allowed.includes(role);
}

export function storeSession(token: string, role: string): void {
  window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
  window.localStorage.setItem(USER_ROLE_KEY, role);
}

export function clearSession(): void {
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(USER_ROLE_KEY);
}

export function storedToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function storedRole(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(USER_ROLE_KEY);
}
