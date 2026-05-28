import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";
const TIMEOUT_MS = 15_000;

// --- Types ---

export interface ApiError {
  message: string;
  status: number;
}

type RequestOptions = {
  method?: string;
  body?: object | FormData;
  headers?: Record<string, string>;
  isFormData?: boolean;
  skipAuthRefresh?: boolean;
};

// --- Token helpers ---

export async function getStoredToken(): Promise<string | null> {
  return AsyncStorage.getItem("authToken");
}

export async function getStoredRefresh(): Promise<string | null> {
  return AsyncStorage.getItem("refreshToken");
}

export async function setStoredTokens(
  access: string,
  refresh: string
): Promise<void> {
  await Promise.all([
    AsyncStorage.setItem("authToken", access),
    AsyncStorage.setItem("refreshToken", refresh),
  ]);
}

export async function clearStoredTokens(): Promise<void> {
  await Promise.all([
    AsyncStorage.removeItem("authToken"),
    AsyncStorage.removeItem("refreshToken"),
    AsyncStorage.removeItem("authUser"),
  ]);
}

// --- Refresh logic ---

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refresh = await getStoredRefresh();
      if (!refresh) return null;

      const res = await fetch(`${BASE_URL}/api/auth/token/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
      });

      if (!res.ok) {
        await clearStoredTokens();
        router.replace("/(auth)/login");
        return null;
      }

      const data = (await res.json()) as { access: string };
      await AsyncStorage.setItem("authToken", data.access);
      return data.access;
    } catch {
      await clearStoredTokens();
      router.replace("/(auth)/login");
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// --- Core fetch wrapper ---

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {},
  retry = true
): Promise<T> {
  const { method = "GET", body, headers: extraHeaders = {}, isFormData, skipAuthRefresh } = options;

  const token = await getStoredToken();

  const headers: Record<string, string> = {
    ...extraHeaders,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(!isFormData ? { "Content-Type": "application/json" } : {}),
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: isFormData
        ? (body as FormData)
        : body != null
        ? JSON.stringify(body)
        : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw { message: "La requête a expiré. Vérifiez votre connexion.", status: 0 } as ApiError;
    }
    throw { message: "Impossible de joindre le serveur. Vérifiez votre connexion.", status: 0 } as ApiError;
  } finally {
    clearTimeout(timeoutId);
  }

  // 401 → try refresh once
  if (res.status === 401 && retry && !skipAuthRefresh) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiFetch<T>(path, options, false);
    }
    throw { message: "Session expirée. Veuillez vous reconnecter.", status: 401 } as ApiError;
  }

  if (!res.ok) {
    let errorMessage = "Une erreur est survenue.";
    try {
      const errBody = (await res.json()) as Record<string, unknown>;
      if (typeof errBody.message === "string") {
        errorMessage = errBody.message;
      } else if (typeof errBody.detail === "string") {
        errorMessage = errBody.detail;
      } else {
        // DRF field errors: { field: "msg" } or { field: ["msg"] }
        const firstKey = Object.keys(errBody)[0];
        if (firstKey) {
          const val = errBody[firstKey];
          if (Array.isArray(val) && typeof val[0] === "string") {
            errorMessage = `${firstKey}: ${val[0]}`;
          } else if (typeof val === "string") {
            errorMessage = val;
          }
        }
      }
    } catch {
      // ignore parse error
    }
    throw { message: errorMessage, status: res.status } as ApiError;
  }

  if (res.status === 204) return undefined as unknown as T;

  return res.json() as Promise<T>;
}

// --- Public API methods ---

export const api = {
  get: <T>(path: string, headers?: Record<string, string>) =>
    apiFetch<T>(path, { method: "GET", headers }),

  post: <T>(path: string, body?: object, headers?: Record<string, string>) =>
    apiFetch<T>(path, { method: "POST", body, headers }),

  patch: <T>(path: string, body?: object, headers?: Record<string, string>) =>
    apiFetch<T>(path, { method: "PATCH", body, headers }),

  put: <T>(path: string, body?: object, headers?: Record<string, string>) =>
    apiFetch<T>(path, { method: "PUT", body, headers }),

  delete: <T>(path: string) =>
    apiFetch<T>(path, { method: "DELETE" }),

  postForm: <T>(path: string, formData: FormData) =>
    apiFetch<T>(path, { method: "POST", body: formData, isFormData: true }),

  patchForm: <T>(path: string, formData: FormData) =>
    apiFetch<T>(path, { method: "PATCH", body: formData, isFormData: true }),
};

export default api;
