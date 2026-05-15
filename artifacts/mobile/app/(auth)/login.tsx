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

export default function LoginScreen() {
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    if (!email.trim() || !password.trim()) {
      setError("Veuillez remplir tous les champs.");
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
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
          <View className="items-center mb-12">
            <Image
              source={require("../../assets/logo.png")}
              style={{ width: 88, height: 88 }}
              resizeMode="contain"
            />
            <Text className="text-white font-black italic uppercase tracking-tighter text-4xl mt-4">
              ATHLO
            </Text>
            <Text className="text-gray-400 text-sm mt-1">
              Votre coach sportif de poche
            </Text>
          </View>

          {/* Card */}
          <View className="bg-card rounded-3xl p-6 border border-border">
            <Text className="text-white font-black italic uppercase tracking-tighter text-2xl mb-6">
              CONNEXION
            </Text>

            {/* Error banner */}
            {error && (
              <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
                <Text className="text-red-400 text-sm">{error}</Text>
              </View>
            )}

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
            <View className="mb-2">
              <Text className="text-gray-400 text-sm mb-2">Mot de passe</Text>
              <View className="flex-row items-center bg-card-alt rounded-xl border border-border">
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor="#6B7280"
                  secureTextEntry={!showPassword}
                  autoComplete="password"
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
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
            </View>

            {/* Forgot password */}
            <View className="items-end mb-6">
              <Link href="/(auth)/forgot-password" asChild>
                <Pressable hitSlop={8}>
                  <Text className="text-primary text-sm">
                    Mot de passe oublié ?
                  </Text>
                </Pressable>
              </Link>
            </View>

            {/* Submit */}
            <Pressable
              onPress={handleLogin}
              disabled={isLoading}
              className={`bg-primary rounded-xl py-4 items-center ${isLoading ? "opacity-60" : ""}`}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white font-black italic uppercase tracking-tighter text-base">
                  SE CONNECTER
                </Text>
              )}
            </Pressable>
          </View>

          {/* Register link */}
          <View className="flex-row justify-center mt-8 gap-1">
            <Text className="text-gray-400">Pas encore de compte ?</Text>
            <Link href="/(auth)/register" asChild>
              <Pressable hitSlop={8}>
                <Text className="text-primary font-semibold">
                  S'inscrire
                </Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
