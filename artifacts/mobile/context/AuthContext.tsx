import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  apiRequest,
  clearStoredTokens,
  setStoredTokens,
} from "@/lib/api";
import { fetchAthleteProfile, fetchCoachProfile, fetchProspectProfile } from "@/lib/profile-api";
import type { ProfileRole, UserProfile } from "@/lib/types";

export type UserType = "coach" | "client";
export type AuthRole = ProfileRole | "client" | string;
export type AuthHomeRoute = "/(tabs)/coach" | "/(tabs)/athlete" | "/(tabs)/prospect";

export interface User {
  id: string;
  name: string;
  email: string;
  userType: UserType;
  role?: AuthRole;
  avatar?: string;
  specialties?: string[];
  bio?: string;
  clients?: number;
  rating?: number;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  role: AuthRole | null;
  profile: UserProfile | null;
  profileLoading: boolean;
  profileError: string | null;
  homeRoute: AuthHomeRoute | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  refreshProfile: () => Promise<UserProfile | null>;
  login: (email: string, password: string) => Promise<AuthHomeRoute | null>;
  signup: (name: string, email: string, password: string) => Promise<AuthHomeRoute | null>;
  setUserType: (type: UserType) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<void>;
}

type AuthPayload = {
  access?: unknown;
  refresh?: unknown;
  token?: unknown;
  user?: unknown;
  id?: unknown;
  pk?: unknown;
  email?: unknown;
  name?: unknown;
  full_name?: unknown;
  first_name?: unknown;
  last_name?: unknown;
  role?: unknown;
  user_type?: unknown;
  userType?: unknown;
  avatar?: unknown;
  bio?: unknown;
};

const USER_STORAGE_KEY = "athlo_user";
const PROFILE_STORAGE_KEY = "athlo_profile";
const AuthContext = createContext<AuthContextType | undefined>(undefined);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function normalizeUserType(role: AuthRole | undefined): UserType {
  return role === "coach" ? "coach" : "client";
}

function isProfileRole(value: AuthRole | null | undefined): value is ProfileRole {
  return value === "coach" || value === "athlete" || value === "prospect";
}

export function getHomeRouteForRole(role: AuthRole | null | undefined): AuthHomeRoute | null {
  if (role === "coach") return "/(tabs)/coach";
  if (role === "athlete") return "/(tabs)/athlete";
  if (role === "prospect") return "/(tabs)/prospect";
  return null;
}

function mapUser(data: unknown, fallbackEmail: string, fallbackName?: string): User {
  const source = isRecord(data) ? data : {};
  const role = stringValue(source.role) ?? stringValue(source.user_type) ?? stringValue(source.userType);
  const firstName = stringValue(source.first_name);
  const lastName = stringValue(source.last_name);
  const composedName = [firstName, lastName].filter(Boolean).join(" ");
  const name =
    stringValue(source.name) ??
    stringValue(source.full_name) ??
    (composedName || undefined) ??
    fallbackName ??
    fallbackEmail;

  return {
    id: String(source.id ?? source.pk ?? fallbackEmail),
    name,
    email: stringValue(source.email) ?? fallbackEmail,
    userType: normalizeUserType(role),
    role,
    avatar: stringValue(source.avatar),
    bio: stringValue(source.bio),
  };
}

function getPayloadUser(payload: AuthPayload): unknown {
  return payload.user ?? payload;
}

function getAccessToken(payload: AuthPayload): string {
  const token = stringValue(payload.access) ?? stringValue(payload.token);
  if (!token) throw new Error("Le backend n'a pas renvoyé de token d'accès.");
  return token;
}

async function persistSession(user: User, accessToken: string, refreshToken: string | null): Promise<void> {
  await Promise.all([
    AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user)),
    setStoredTokens(accessToken, refreshToken),
  ]);
}

async function fetchProfileByRole(role: ProfileRole): Promise<UserProfile> {
  if (role === "coach") return fetchCoachProfile();
  if (role === "athlete") return fetchAthleteProfile();
  return fetchProspectProfile();
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSession();
  }, []);

  const role = useMemo<AuthRole | null>(() => user?.role ?? user?.userType ?? null, [user]);
  const homeRoute = useMemo(() => getHomeRouteForRole(role), [role]);

  async function loadSession() {
    try {
      await Promise.all([AsyncStorage.multiRemove([USER_STORAGE_KEY, PROFILE_STORAGE_KEY]), clearStoredTokens()]);
      setUser(null);
      setToken(null);
      setProfile(null);
      setProfileError(null);
    } finally {
      setIsLoading(false);
    }
  }

  async function refreshProfile(): Promise<UserProfile | null> {
    if (!isProfileRole(role)) return null;

    setProfileLoading(true);
    setProfileError(null);

    try {
      const loadedProfile = await fetchProfileByRole(role);
      await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(loadedProfile));
      setProfile(loadedProfile);
      return loadedProfile;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible de charger le profil.";
      setProfileError(message);
      return null;
    } finally {
      setProfileLoading(false);
    }
  }

  async function login(email: string, password: string): Promise<AuthHomeRoute | null> {
    const payload = await apiRequest<AuthPayload>("/api/auth/login/", {
      method: "POST",
      authenticated: false,
      body: { email, password },
    });
    const accessToken = getAccessToken(payload);
    const refreshToken = stringValue(payload.refresh) ?? null;
    const authenticatedUser = mapUser(getPayloadUser(payload), email);

    await persistSession(authenticatedUser, accessToken, refreshToken);
    setUser(authenticatedUser);
    setToken(accessToken);

    if (isProfileRole(authenticatedUser.role)) {
      setProfileLoading(true);
      setProfileError(null);
      try {
        const loadedProfile = await fetchProfileByRole(authenticatedUser.role);
        await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(loadedProfile));
        setProfile(loadedProfile);
      } catch (error) {
        setProfileError(error instanceof Error ? error.message : "Impossible de charger le profil.");
      } finally {
        setProfileLoading(false);
      }
    }

    return getHomeRouteForRole(authenticatedUser.role);
  }

  async function signup(name: string, email: string, password: string): Promise<AuthHomeRoute | null> {
    const payload = await apiRequest<AuthPayload>("/api/auth/register/", {
      method: "POST",
      authenticated: false,
      body: { name, full_name: name, email, username: email, password },
    });
    const directAccessToken = stringValue(payload.access) ?? stringValue(payload.token);

    if (directAccessToken) {
      const refreshToken = stringValue(payload.refresh) ?? null;
      const registeredUser = mapUser(getPayloadUser(payload), email, name);

      await persistSession(registeredUser, directAccessToken, refreshToken);
      setUser(registeredUser);
      setToken(directAccessToken);
      return getHomeRouteForRole(registeredUser.role);
    }

    return login(email, password);
  }

  async function setUserType(type: UserType) {
    if (!user) return;
    const updated = { ...user, userType: type, role: type };
    await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
    setUser(updated);
  }

  async function logout() {
    await Promise.all([AsyncStorage.multiRemove([USER_STORAGE_KEY, PROFILE_STORAGE_KEY]), clearStoredTokens()]);
    setUser(null);
    setToken(null);
    setProfile(null);
    setProfileError(null);
    router.replace("/(auth)/login");
  }

  async function updateUser(updates: Partial<User>) {
    if (!user) return;
    const updated = { ...user, ...updates };
    await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
    setUser(updated);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role,
        profile,
        profileLoading,
        profileError,
        homeRoute,
        isAuthenticated: Boolean(user && token),
        isLoading,
        refreshProfile,
        login,
        signup,
        setUserType,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
