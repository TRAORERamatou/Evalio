/**
 * Client API minimal pour l'espace enseignant.
 *
 * La PWA est un client public : la base API est lue depuis NEXT_PUBLIC_API_URL
 * (voir web/.env.example et web/README.md). Le token d'accès reste dans
 * localStorage côté navigateur ; il n'est jamais envoyé au serveur Next.js.
 */

export const ACCESS_TOKEN_KEY = "evalio.accessToken";
export const USER_ROLE_KEY = "evalio.userRole";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function apiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  const base = configured && configured.trim() !== ""
    ? configured.trim()
    : "http://localhost:3000/api/v1";
  return base.replace(/\/+$/, "");
}

function asMessage(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim() !== "") return value.trim();
  return undefined;
}

/** Déballage de { data: ... } et traduction des erreurs { error: { code, message } }. */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body !== undefined) headers.set("Content-Type", "application/json");

  const token = typeof window === "undefined" ? null : window.localStorage.getItem(ACCESS_TOKEN_KEY);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Impossible de joindre l'API. Vérifiez NEXT_PUBLIC_API_URL et la connexion réseau.",
    );
  }

  let payload: unknown = null;
  const body = await response.text();
  if (body !== "") {
    try {
      payload = JSON.parse(body) as unknown;
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const errorObject =
      payload !== null && typeof payload === "object" && "error" in payload
        ? (payload as { error?: unknown }).error
        : undefined;
    const details =
      errorObject !== null && typeof errorObject === "object"
        ? (errorObject as { code?: unknown; message?: unknown; details?: unknown })
        : undefined;

    let message = asMessage(details?.message) ?? `Requête refusée (${response.status}).`;
    const fields = Array.isArray(details?.details)
      ? (details?.details as Array<{ field?: string; message?: string }>)
          .map((item) => `${item.field ?? "champ"} : ${item.message ?? "valeur invalide"}`)
          .join(" ; ")
      : "";
    if (fields !== "") message = `${message} (${fields})`;

    throw new ApiError(
      response.status,
      asMessage(details?.code) ?? "HTTP_ERROR",
      message,
    );
  }

  if (payload !== null && typeof payload === "object" && "data" in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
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

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Erreur inattendue.";
}
