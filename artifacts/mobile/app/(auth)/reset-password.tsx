import { Link, useLocalSearchParams } from "expo-router";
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

function getStrength(p: string): { score: number; label: string; color: string } {
  if (p.length === 0) return { score: 0, label: "", color: "#3D3D3D" };
  let score = 0;
  if (p.length >= 8) score++;
  if (/[A-Z]/.test(p)) score++;
  if (/[0-9]/.test(p)) score++;
  if (/[^A-Za-z0-9]/.test(p)) score++;
  if (score <= 1) return { score, label: "Faible", color: "#EF4444" };
  if (score === 2) return { score, label: "Moyen", color: "#F59E0B" };
  if (score === 3) return { score, label: "Fort", color: "#10B981" };
  return { score, label: "Très fort", color: "#FF6B00" };
}

export default function ResetPasswordScreen() {
  const { uid, token } = useLocalSearchParams<{ uid: string; token: string }>();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const strength = getStrength(password);

  async function handleSubmit() {
    if (!password || !confirm) {
      setError("Veuillez remplir tous les champs.");
      return;
    }
    if (password !== confirm) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    if (!uid || !token) {
      setError("Lien de réinitialisation invalide ou expiré.");
      return;
    }

    setError(null);
    setIsLoading(true);

    const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";
    try {
      const res = await fetch(`${BASE_URL}/api/auth/reset-password/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid, token, new_password: password, confirm_password: confirm }),
      });
      if (!res.ok) {
        const body = (await res.json()) as { message?: string; detail?: string };
        throw new Error(body.message ?? body.detail ?? "Lien invalide ou expiré.");
      }
      setSuccess(true);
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
          <View className="items-center mb-10">
            <Text className="text-white font-black italic uppercase tracking-tighter text-5xl">
              ATHLO
            </Text>
          </View>

          {success ? (
            <View className="bg-card rounded-3xl p-6 border border-border items-center">
              <Text className="text-5xl mb-4">🏆</Text>
              <Text className="text-white font-black italic uppercase tracking-tighter text-xl mb-3 text-center">
                MOT DE PASSE CHANGÉ
              </Text>
              <Text className="text-gray-400 text-sm text-center leading-5 mb-6">
                Votre mot de passe a été réinitialisé avec succès. Vous pouvez maintenant vous connecter.
              </Text>
              <Link href="/(auth)/login" asChild>
                <Pressable className="bg-primary rounded-xl py-3.5 px-8 items-center">
                  <Text className="text-white font-black italic uppercase tracking-tighter">
                    SE CONNECTER
                  </Text>
                </Pressable>
              </Link>
            </View>
          ) : (
            <View className="bg-card rounded-3xl p-6 border border-border">
              <Text className="text-white font-black italic uppercase tracking-tighter text-2xl mb-2">
                NOUVEAU MOT DE PASSE
              </Text>
              <Text className="text-gray-400 text-sm mb-6 leading-5">
                Choisissez un mot de passe sécurisé d'au moins 8 caractères.
              </Text>

              {error && (
                <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
                  <Text className="text-red-400 text-sm">{error}</Text>
                </View>
              )}

              {/* Password field */}
              <View className="mb-4">
                <Text className="text-gray-400 text-sm mb-2">Nouveau mot de passe</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor="#6B7280"
                  secureTextEntry
                  autoCapitalize="none"
                  className="bg-card-alt rounded-xl px-4 py-3.5 text-white text-base border border-border"
                />
                {password.length > 0 && (
                  <View className="mt-2">
                    <View className="flex-row gap-1">
                      {[1, 2, 3, 4].map((i) => (
                        <View
                          key={i}
                          style={{
                            flex: 1,
                            height: 4,
                            borderRadius: 2,
                            backgroundColor: i <= strength.score ? strength.color : "#3D3D3D",
                          }}
                        />
                      ))}
                    </View>
                    {strength.label ? (
                      <Text className="text-xs mt-1" style={{ color: strength.color }}>
                        {strength.label}
                      </Text>
                    ) : null}
                  </View>
                )}
              </View>

              {/* Confirm field */}
              <View className="mb-6">
                <Text className="text-gray-400 text-sm mb-2">Confirmer le mot de passe</Text>
                <TextInput
                  value={confirm}
                  onChangeText={setConfirm}
                  placeholder="••••••••"
                  placeholderTextColor="#6B7280"
                  secureTextEntry
                  autoCapitalize="none"
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit}
                  className="bg-card-alt rounded-xl px-4 py-3.5 text-white text-base border border-border"
                />
              </View>

              <Pressable
                onPress={handleSubmit}
                disabled={isLoading}
                className={`bg-primary rounded-xl py-4 items-center mb-4 ${isLoading ? "opacity-60" : ""}`}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white font-black italic uppercase tracking-tighter text-base">
                    RÉINITIALISER
                  </Text>
                )}
              </Pressable>

              <Link href="/(auth)/login" asChild>
                <Pressable className="items-center py-2">
                  <Text className="text-gray-400 text-sm">← Retour à la connexion</Text>
                </Pressable>
              </Link>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
