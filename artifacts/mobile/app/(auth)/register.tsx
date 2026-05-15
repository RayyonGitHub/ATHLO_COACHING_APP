import { Link } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { useAuth } from "@/context/AuthContext";

type Role = "coach" | "prospect";

interface RegisterResponse {
  message: string;
  user: { id: number; email: string; name: string; role: string };
}

export default function RegisterScreen() {
  const { login } = useAuth();

  const [role, setRole] = useState<Role>("prospect");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRegister() {
    if (!fullName.trim() || !email.trim() || !password.trim()) {
      setError("Veuillez remplir tous les champs.");
      return;
    }
    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    setError(null);
    setIsLoading(true);

    const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";

    try {
      const res = await fetch(`${BASE_URL}/api/auth/register/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          fullName: fullName.trim(),
          role,
        }),
      });

      if (!res.ok) {
        const body = (await res.json()) as { message?: string };
        throw new Error(body.message ?? "L'inscription a échoué.");
      }

      // Auto-login after successful registration
      await login(email.trim().toLowerCase(), password);
      // login() handles redirect based on role
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="flex-1 bg-background-deep"
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 justify-center px-6 py-12">
          {/* Logo */}
          <View className="items-center mb-10">
            <Image
              source={require("../../assets/logo.png")}
              style={{ width: 72, height: 72 }}
              resizeMode="contain"
            />
            <Text className="text-white font-black italic uppercase tracking-tighter text-4xl mt-3">
              ATHLO
            </Text>
          </View>

          {/* Card */}
          <View className="bg-card rounded-3xl p-6 border border-border">
            <Text className="text-white font-black italic uppercase tracking-tighter text-2xl mb-6">
              INSCRIPTION
            </Text>

            {/* Role pills */}
            <View className="mb-6">
              <Text className="text-gray-400 text-sm mb-3">Je suis un(e)</Text>
              <View className="flex-row gap-3">
                {(["coach", "prospect"] as Role[]).map((r) => (
                  <Pressable
                    key={r}
                    onPress={() => setRole(r)}
                    className={`flex-1 py-3 rounded-xl items-center border ${
                      role === r
                        ? "bg-primary border-primary"
                        : "bg-card-alt border-border"
                    }`}
                  >
                    <Text
                      className={`font-black italic uppercase tracking-tighter text-sm ${
                        role === r ? "text-white" : "text-gray-400"
                      }`}
                    >
                      {r === "coach" ? "COACH" : "PROSPECT"}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Error banner */}
            {error && (
              <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
                <Text className="text-red-400 text-sm">{error}</Text>
              </View>
            )}

            {/* Full name */}
            <View className="mb-4">
              <Text className="text-gray-400 text-sm mb-2">Nom complet</Text>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder="Jean Dupont"
                placeholderTextColor="#6B7280"
                autoCapitalize="words"
                returnKeyType="next"
                className="bg-card-alt rounded-xl px-4 py-3.5 text-white text-base border border-border"
              />
            </View>

            {/* Email */}
            <View className="mb-4">
              <Text className="text-gray-400 text-sm mb-2">Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="votre@email.com"
                placeholderTextColor="#6B7280"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                returnKeyType="next"
                className="bg-card-alt rounded-xl px-4 py-3.5 text-white text-base border border-border"
              />
            </View>

            {/* Password */}
            <View className="mb-6">
              <Text className="text-gray-400 text-sm mb-2">Mot de passe</Text>
              <View className="flex-row items-center bg-card-alt rounded-xl border border-border">
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor="#6B7280"
                  secureTextEntry={!showPassword}
                  returnKeyType="done"
                  onSubmitEditing={handleRegister}
                  className="flex-1 px-4 py-3.5 text-white text-base"
                />
                <Pressable
                  onPress={() => setShowPassword((v) => !v)}
                  className="px-4 py-3.5"
                  hitSlop={8}
                >
                  <Text className="text-gray-400 text-xs">
                    {showPassword ? "CACHER" : "VOIR"}
                  </Text>
                </Pressable>
              </View>
              <Text className="text-gray-500 text-xs mt-1.5">
                Minimum 8 caractères
              </Text>
            </View>

            {/* Submit */}
            <Pressable
              onPress={handleRegister}
              disabled={isLoading}
              className={`bg-primary rounded-xl py-4 items-center ${isLoading ? "opacity-60" : ""}`}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white font-black italic uppercase tracking-tighter text-base">
                  CRÉER MON COMPTE
                </Text>
              )}
            </Pressable>
          </View>

          {/* Login link */}
          <View className="flex-row justify-center mt-8 gap-1">
            <Text className="text-gray-400">Déjà un compte ?</Text>
            <Link href="/(auth)/login" asChild>
              <Pressable hitSlop={8}>
                <Text className="text-primary font-semibold">Se connecter</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
