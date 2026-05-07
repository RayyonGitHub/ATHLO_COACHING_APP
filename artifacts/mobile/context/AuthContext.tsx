import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export type UserType = "coach" | "client";

export interface User {
  id: string;
  name: string;
  email: string;
  userType: UserType;
  avatar?: string;
  specialties?: string[];
  bio?: string;
  clients?: number;
  rating?: number;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  setUserType: (type: UserType) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const COACH_USER: User = {
  id: "coach_1",
  name: "Marcus Chen",
  email: "marcus@athlo.io",
  userType: "coach",
  specialties: ["Strength", "HIIT", "Nutrition"],
  bio: "Elite performance coach with 8+ years experience",
  clients: 24,
  rating: 4.9,
};

const CLIENT_USER: User = {
  id: "client_1",
  name: "Alex Rivera",
  email: "alex@gmail.com",
  userType: "client",
  bio: "Training for the NYC Marathon 2025",
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  async function loadUser() {
    try {
      const stored = await AsyncStorage.getItem("athlo_user");
      if (stored) {
        setUser(JSON.parse(stored));
      }
    } catch {
    } finally {
      setIsLoading(false);
    }
  }

  async function login(email: string, _password: string) {
    const u = email.includes("coach") ? COACH_USER : CLIENT_USER;
    await AsyncStorage.setItem("athlo_user", JSON.stringify(u));
    setUser(u);
  }

  async function signup(name: string, email: string, _password: string) {
    const u: User = {
      id: Date.now().toString(),
      name,
      email,
      userType: "client",
    };
    await AsyncStorage.setItem("athlo_user", JSON.stringify(u));
    setUser(u);
  }

  async function setUserType(type: UserType) {
    if (!user) return;
    const updated = { ...user, userType: type };
    await AsyncStorage.setItem("athlo_user", JSON.stringify(updated));
    setUser(updated);
  }

  async function logout() {
    await AsyncStorage.removeItem("athlo_user");
    setUser(null);
  }

  async function updateUser(updates: Partial<User>) {
    if (!user) return;
    const updated = { ...user, ...updates };
    await AsyncStorage.setItem("athlo_user", JSON.stringify(updated));
    setUser(updated);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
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
