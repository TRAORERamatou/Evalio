/**
 * Client API minimal pour le portail et les espaces web Evalio.
 *
 * La PWA est un client public : la base API est lue depuis NEXT_PUBLIC_API_URL
 * (voir web/.env.example et web/README.md). Le token d'accès reste dans
 * localStorage côté navigateur ; il n'est jamais envoyé au serveur Next.js.
 */

/* La session et les rôles sont centralisés dans lib/auth.ts. Les réexports
   ci-dessous gardent les imports existants des espaces web valides. */
import { ACCESS_TOKEN_KEY } from "./auth";

export {
  ACCESS_TOKEN_KEY,
  USER_ROLE_KEY,
  clearSession,
  storedToken,
  storeSession,
} from "./auth";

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
  if (configured && configured.trim() !== "") {
    return configured.trim().replace(/\/+$/, "");
  }
  // Pas d'URL configurée : en production on ne tente pas une API inexistante.
  return isProduction()
    ? "https://api.non-configuree.invalid/api/v1"
    : "http://localhost:3000/api/v1";
}

function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

/** Vrai si l'API n'a pas encore été configurée dans cet environnement. */
export function isApiUnconfigured(): boolean {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  return !configured || configured.trim() === "";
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
    if (isApiUnconfigured()) {
      throw new ApiError(
        0,
        "API_NOT_CONFIGURED",
        "L'API n'est pas encore configurée sur cet environnement. "
          + "Contactez l'équipe Evalio (Ramatou, Team Lead) pour obtenir l'URL de l'API.",
      );
    }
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

    if (response.status === 401 && typeof window !== "undefined") {
      const isAuthRoute = path.startsWith("/auth/login") || path.startsWith("/auth/register");
      const hasToken = Boolean(window.localStorage.getItem(ACCESS_TOKEN_KEY));
      if (hasToken && !isAuthRoute) {
        window.localStorage.removeItem(ACCESS_TOKEN_KEY);
        window.localStorage.removeItem("evalio.userRole");
        const here = window.location.pathname;
        if (!here.startsWith("/login") && !here.startsWith("/auth/login")) {
          window.location.assign("/login?reason=session-expired");
        }
      }
    }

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

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Erreur inattendue.";
}
