import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  apiRequest,
  clearStoredTokens,
  getStoredAccessToken,
  refreshAccessToken,
  setStoredTokens,
} from "@/lib/api";

export type UserType = "coach" | "client";
export type AuthRole = "coach" | "athlete" | "prospect" | "client" | string;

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
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSession();
  }, []);

  const role = useMemo<AuthRole | null>(() => user?.role ?? user?.userType ?? null, [user]);

  async function loadSession() {
    try {
      const [storedUser, storedToken] = await Promise.all([
        AsyncStorage.getItem(USER_STORAGE_KEY),
        getStoredAccessToken(),
      ]);
      const validToken = storedToken ?? (await refreshAccessToken());

      if (storedUser && validToken) {
        const parsedUser = JSON.parse(storedUser) as unknown;
        if (isRecord(parsedUser)) {
          setUser(mapUser(parsedUser, stringValue(parsedUser.email) ?? ""));
          setToken(validToken);
        }
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function login(email: string, password: string) {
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
  }

  async function signup(name: string, email: string, password: string) {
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
      return;
    }

    await login(email, password);
  }

  async function setUserType(type: UserType) {
    if (!user) return;
    const updated = { ...user, userType: type, role: type };
    await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
    setUser(updated);
  }

  async function logout() {
    await Promise.all([AsyncStorage.removeItem(USER_STORAGE_KEY), clearStoredTokens()]);
    setUser(null);
    setToken(null);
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
        isAuthenticated: Boolean(user && token),
        isLoading,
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
