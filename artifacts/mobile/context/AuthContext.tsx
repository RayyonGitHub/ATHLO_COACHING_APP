import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { clearStoredTokens, setStoredTokens } from "@/lib/api";
import { getCoachTarifs } from "@/lib/coach-tarifs";
import {
  fetchCoachProfile,
  fetchAthleteProfile,
  fetchProspectProfile,
  fetchResponsableProfile,
} from "@/lib/profile-api";
import type {
  AnyProfile,
  AuthUser,
  CoachProfile,
  Role,
} from "@/lib/types";

// --- Types ---

interface LoginResponse {
  token: string;
  refresh: string;
  user: AuthUser;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  role: Role | null;
  profile: AnyProfile | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  loginWithTokens: (token: string, refresh: string, user: AuthUser) => Promise<void>;
}

// --- Context ---

const AuthContext = createContext<AuthContextValue | null>(null);

// --- Helpers ---

async function loadProfileForRole(role: Role): Promise<AnyProfile | null> {
  try {
    switch (role) {
      case "coach":
        return await fetchCoachProfile();
      case "athlete":
        return await fetchAthleteProfile();
      case "prospect":
        return await fetchProspectProfile();
      case "responsable":
        return await fetchResponsableProfile();
    }
  } catch {
    return null;
  }
}

function normalizeProfile(profile: AnyProfile | null): AnyProfile | null {
  if (!profile || !("offres_tarifs" in profile || "stripe_onboarding_complete" in profile)) {
    return profile;
  }
  return {
    ...(profile as CoachProfile),
    offres_tarifs: getCoachTarifs(profile as CoachProfile),
  };
}

function redirectByRole(role: Role) {
  switch (role) {
    case "coach":
      router.replace("/(tabs)/coach");
      break;
    case "athlete":
      router.replace("/(tabs)/athlete");
      break;
    case "prospect":
      router.replace("/(tabs)/prospect");
      break;
    case "responsable":
      router.replace("/(tabs)/responsable");
      break;
  }
}

// --- Provider ---

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<AnyProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore session from AsyncStorage on mount
  useEffect(() => {
    (async () => {
      try {
        const [storedToken, storedUser, storedProfile] = await Promise.all([
          AsyncStorage.getItem("authToken"),
          AsyncStorage.getItem("authUser"),
          AsyncStorage.getItem("authProfile"),
        ]);
        if (storedToken && storedUser) {
          const parsedUser = JSON.parse(storedUser) as AuthUser;
          const parsedProfile = storedProfile
            ? (JSON.parse(storedProfile) as AnyProfile)
            : null;
          setToken(storedToken);
          setUser(parsedUser);
          setProfile(normalizeProfile(parsedProfile));
        }
      } catch {
        // corrupted storage — start fresh
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15_000);

    let res: Response;
    try {
      res = await fetch(`${BASE_URL}/api/auth/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        signal: controller.signal,
      });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new Error(
          "La requête a expiré. Vérifiez que le serveur est démarré."
        );
      }
      throw new Error(
        `Impossible de joindre le serveur (${BASE_URL}). Est-il démarré ?`
      );
    } finally {
      clearTimeout(timeoutId);
    }

    if (!res.ok) {
      let message = "Email ou mot de passe incorrect";
      try {
        const body = (await res.json()) as { message?: string };
        if (body.message) message = body.message;
      } catch {
        // ignore
      }
      throw new Error(message);
    }

    const data = (await res.json()) as LoginResponse;
    await setStoredTokens(data.token, data.refresh);
    await AsyncStorage.setItem("authUser", JSON.stringify(data.user));

    // Fetch profile (token is now in AsyncStorage so api.get() will use it)
    const fetchedProfile = normalizeProfile(await loadProfileForRole(data.user.role));
    if (fetchedProfile) {
      await AsyncStorage.setItem("authProfile", JSON.stringify(fetchedProfile));
    }

    setToken(data.token);
    setUser(data.user);
    setProfile(fetchedProfile);

    redirectByRole(data.user.role);
  }, []);

  const logout = useCallback(async () => {
    await clearStoredTokens();
    await AsyncStorage.removeItem("authProfile");
    setToken(null);
    setUser(null);
    setProfile(null);
    router.replace("/(auth)/login");
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user?.role) return;
    const fetchedProfile = normalizeProfile(await loadProfileForRole(user.role));
    if (fetchedProfile) {
      await AsyncStorage.setItem("authProfile", JSON.stringify(fetchedProfile));
      setProfile(fetchedProfile);
    }
  }, [user]);

  const loginWithTokens = useCallback(async (
    tokenStr: string,
    refresh: string,
    newUser: AuthUser,
  ) => {
    await setStoredTokens(tokenStr, refresh);
    await AsyncStorage.setItem("authUser", JSON.stringify(newUser));
    const fetchedProfile = normalizeProfile(await loadProfileForRole(newUser.role));
    if (fetchedProfile) {
      await AsyncStorage.setItem("authProfile", JSON.stringify(fetchedProfile));
    }
    setToken(tokenStr);
    setUser(newUser);
    setProfile(fetchedProfile);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role: user?.role ?? null,
        profile,
        isLoading,
        login,
        logout,
        refreshProfile,
        loginWithTokens,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// --- Hook ---

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

// Re-export types for convenience
export type { Role, AuthUser, AnyProfile };
