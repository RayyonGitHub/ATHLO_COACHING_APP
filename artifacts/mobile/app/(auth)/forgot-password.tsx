import { Link } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit() {
    if (!email.trim()) {
      setError("Veuillez entrer votre adresse email.");
      return;
    }

    setError(null);
    setIsLoading(true);

    const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";

    try {
      const res = await fetch(`${BASE_URL}/api/auth/forgot-password/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      if (!res.ok) {
        const body = (await res.json()) as { message?: string };
        throw new Error(body.message ?? "Une erreur est survenue.");
      }

      setSubmitted(true);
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
            <Text className="text-white font-black italic uppercase tracking-tighter text-5xl">
              ATHLO
            </Text>
          </View>

          {submitted ? (
            /* Success state */
            <View className="bg-card rounded-3xl p-6 border border-border items-center">
              <View className="w-16 h-16 rounded-full bg-primary/20 items-center justify-center mb-4">
                <Text className="text-3xl">✉️</Text>
              </View>
              <Text className="text-white font-black italic uppercase tracking-tighter text-xl mb-3 text-center">
                EMAIL ENVOYÉ
              </Text>
              <Text className="text-gray-400 text-sm text-center leading-5 mb-6">
                Si un compte existe pour cette adresse, vous recevrez un email
                contenant un lien pour réinitialiser votre mot de passe.
              </Text>
              <Link href="/(auth)/login" asChild>
                <Pressable className="bg-primary rounded-xl py-3.5 px-8 items-center">
                  <Text className="text-white font-black italic uppercase tracking-tighter">
                    RETOUR À LA CONNEXION
                  </Text>
                </Pressable>
              </Link>
            </View>
          ) : (
            /* Form */
            <View className="bg-card rounded-3xl p-6 border border-border">
              <Text className="text-white font-black italic uppercase tracking-tighter text-2xl mb-2">
                MOT DE PASSE OUBLIÉ
              </Text>
              <Text className="text-gray-400 text-sm mb-6 leading-5">
                Entrez votre adresse email pour recevoir un lien de
                réinitialisation.
              </Text>

              {/* Error banner */}
              {error && (
                <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
                  <Text className="text-red-400 text-sm">{error}</Text>
                </View>
              )}

              {/* Email */}
              <View className="mb-6">
                <Text className="text-gray-400 text-sm mb-2">Email</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="votre@email.com"
                  placeholderTextColor="#6B7280"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit}
                  className="bg-card-alt rounded-xl px-4 py-3.5 text-white text-base border border-border"
                />
              </View>

              {/* Submit */}
              <Pressable
                onPress={handleSubmit}
                disabled={isLoading}
                className={`bg-primary rounded-xl py-4 items-center mb-4 ${isLoading ? "opacity-60" : ""}`}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white font-black italic uppercase tracking-tighter text-base">
                    ENVOYER LE LIEN
                  </Text>
                )}
              </Pressable>

              {/* Back to login */}
              <Link href="/(auth)/login" asChild>
                <Pressable className="items-center py-2">
                  <Text className="text-gray-400 text-sm">
                    ← Retour à la connexion
                  </Text>
                </Pressable>
              </Link>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
