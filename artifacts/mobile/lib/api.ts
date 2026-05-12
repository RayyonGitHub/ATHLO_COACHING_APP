import AsyncStorage from "@react-native-async-storage/async-storage";

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";

export const AUTH_ACCESS_TOKEN_KEY = "athlo_access_token";
export const AUTH_REFRESH_TOKEN_KEY = "athlo_refresh_token";

const REQUEST_TIMEOUT_MS = 15000;

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

type ApiRequestOptions = {
  method?: HttpMethod;
  body?: JsonValue;
  headers?: HeadersInit;
  authenticated?: boolean;
  retryOnUnauthorized?: boolean;
};

export class ApiRequestError extends Error {
  readonly status: number | null;
  readonly data: unknown;

  constructor(message: string, status: number | null = null, data: unknown = null) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.data = data;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

function buildUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

function stringifyBackendValue(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    const parts = value.map(stringifyBackendValue).filter((item): item is string => item !== null);
    return parts.length > 0 ? parts.join("\n") : null;
  }
  if (isRecord(value)) {
    const parts = Object.entries(value)
      .map(([field, fieldValue]) => {
        const message = stringifyBackendValue(fieldValue);
        return message ? `${field}: ${message}` : null;
      })
      .filter((item): item is string => item !== null);
    return parts.length > 0 ? parts.join("\n") : null;
  }
  return null;
}

export function getBackendErrorMessage(data: unknown, fallback: string): string {
  if (isRecord(data)) {
    const directMessage = data.detail ?? data.message ?? data.error ?? data.non_field_errors;
    const parsedDirectMessage = stringifyBackendValue(directMessage);
    if (parsedDirectMessage) return parsedDirectMessage;

    const fieldMessages = Object.entries(data)
      .map(([field, value]) => {
        const message = stringifyBackendValue(value);
        return message ? `${field}: ${message}` : null;
      })
      .filter((item): item is string => item !== null);

    if (fieldMessages.length > 0) return fieldMessages.join("\n");
  }

  const parsed = stringifyBackendValue(data);
  return parsed ?? fallback;
}

async function parseResponseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text.trim()) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (isAbortError(error)) {
      throw new ApiRequestError("La requête a expiré. Vérifiez votre connexion et réessayez.");
    }
    throw new ApiRequestError("Impossible de joindre le serveur. Vérifiez votre connexion réseau.");
  } finally {
    clearTimeout(timeout);
  }
}

export async function getStoredAccessToken(): Promise<string | null> {
  return AsyncStorage.getItem(AUTH_ACCESS_TOKEN_KEY);
}

export async function getStoredRefreshToken(): Promise<string | null> {
  return AsyncStorage.getItem(AUTH_REFRESH_TOKEN_KEY);
}

export async function setStoredTokens(accessToken: string, refreshToken: string | null): Promise<void> {
  const operations: Promise<void>[] = [AsyncStorage.setItem(AUTH_ACCESS_TOKEN_KEY, accessToken)];

  if (refreshToken) {
    operations.push(AsyncStorage.setItem(AUTH_REFRESH_TOKEN_KEY, refreshToken));
  }

  await Promise.all(operations);
}

export async function clearStoredTokens(): Promise<void> {
  await AsyncStorage.multiRemove([AUTH_ACCESS_TOKEN_KEY, AUTH_REFRESH_TOKEN_KEY]);
}

export async function refreshAccessToken(): Promise<string | null> {
  const refresh = await getStoredRefreshToken();
  if (!refresh) return null;

  const response = await fetchWithTimeout(buildUrl("/api/auth/token/refresh/"), {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ refresh }),
  });

  const data = await parseResponseBody(response);

  if (!response.ok) {
    await clearStoredTokens();
    return null;
  }

  if (!isRecord(data) || typeof data.access !== "string") return null;

  await setStoredTokens(data.access, typeof data.refresh === "string" ? data.refresh : null);
  return data.access;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const {
    method = "GET",
    body,
    headers: customHeaders,
    authenticated = true,
    retryOnUnauthorized = true,
  } = options;

  const headers = new Headers(customHeaders);
  headers.set("Accept", "application/json");

  if (body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (authenticated && !headers.has("Authorization")) {
    const token = await getStoredAccessToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetchWithTimeout(buildUrl(path), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 401 && authenticated && retryOnUnauthorized) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiRequest<T>(path, { ...options, retryOnUnauthorized: false });
    }
  }

  const data = await parseResponseBody(response);

  if (!response.ok) {
    throw new ApiRequestError(
      getBackendErrorMessage(data, response.status === 401 ? "Session expirée. Connectez-vous à nouveau." : "Une erreur est survenue."),
      response.status,
      data,
    );
  }

  return data as T;
}
