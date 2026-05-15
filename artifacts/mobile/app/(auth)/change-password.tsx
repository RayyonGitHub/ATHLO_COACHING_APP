import { router } from "expo-router";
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
import { SafeAreaView } from "react-native-safe-area-context";

import api from "@/lib/api";

// --- Password strength ---

type StrengthLevel = 0 | 1 | 2 | 3 | 4;

interface StrengthResult {
  level: StrengthLevel;
  label: string;
  color: string;
}

function getPasswordStrength(password: string): StrengthResult {
  if (!password) return { level: 0, label: "", color: "" };

  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const level = Math.min(4, score) as StrengthLevel;
  const labels: Record<StrengthLevel, string> = {
    0: "",
    1: "Faible",
    2: "Moyen",
    3: "Bon",
    4: "Robuste",
  };
  const colors: Record<StrengthLevel, string> = {
    0: "",
    1: "#EF4444",
    2: "#F59E0B",
    3: "#3B82F6",
    4: "#22C55E",
  };

  return { level, label: labels[level], color: colors[level] };
}

function StrengthBar({ password }: { password: string }) {
  const { level, label, color } = getPasswordStrength(password);
  if (!password) return null;

  return (
    <View className="mt-2">
      <View className="flex-row gap-1 mb-1">
        {([1, 2, 3, 4] as StrengthLevel[]).map((i) => (
          <View
            key={i}
            style={{
              flex: 1,
              height: 4,
              borderRadius: 2,
              backgroundColor: i <= level ? color : "#2D2D2D",
            }}
          />
        ))}
      </View>
      {label ? (
        <Text style={{ color, fontSize: 11 }}>{label}</Text>
      ) : null}
    </View>
  );
}

// --- Screen ---

export default function ChangePasswordScreen() {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit() {
    setError(null);

    if (!oldPassword || !newPassword || !confirm) {
      setError("Veuillez remplir tous les champs.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Le nouveau mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    if (newPassword !== confirm) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    setIsLoading(true);
    try {
      await api.post("/api/auth/change-password/", {
        old_password: oldPassword,
        new_password: newPassword,
      });
      setSuccess(true);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
          ? String((err as { message: unknown }).message)
          : "Une erreur est survenue.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }

  if (success) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center px-6">
          <View className="w-16 h-16 rounded-full bg-green-500/20 border border-green-500/40 items-center justify-center mb-6">
            <Text className="text-green-400 text-2xl">✓</Text>
          </View>
          <Text className="text-white font-black italic uppercase tracking-tighter text-2xl text-center mb-3">
            MOT DE PASSE MODIFIÉ
          </Text>
          <Text className="text-gray-400 text-center mb-8">
            Votre mot de passe a été mis à jour avec succès.
          </Text>
          <Pressable
            onPress={() => router.back()}
            className="bg-primary rounded-xl py-4 px-8"
          >
            <Text className="text-white font-black italic uppercase tracking-tighter text-sm">
              RETOUR
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="px-6 pt-6">
            {/* Header */}
            <Pressable onPress={() => router.back()} className="mb-6" hitSlop={12}>
              <Text className="text-primary text-sm font-semibold">
                ← Retour
              </Text>
            </Pressable>

            <Text className="text-white font-black italic uppercase tracking-tighter text-3xl mb-2">
              MOT DE PASSE
            </Text>
            <Text className="text-gray-400 text-sm mb-8">
              Choisissez un mot de passe fort d'au moins 8 caractères.
            </Text>

            <View className="bg-card rounded-2xl p-4 border border-border">
              {/* Error */}
              {error && (
                <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
                  <Text className="text-red-400 text-sm">{error}</Text>
                </View>
              )}

              {/* Ancien mdp */}
              <View className="mb-4">
                <Text className="text-gray-400 text-xs mb-1.5">
                  Ancien mot de passe
                </Text>
                <View className="flex-row items-center bg-card-alt rounded-xl border border-border">
                  <TextInput
                    value={oldPassword}
                    onChangeText={setOldPassword}
                    placeholder="••••••••"
                    placeholderTextColor="#6B7280"
                    secureTextEntry={!showOld}
                    className="flex-1 px-3 py-3 text-white text-sm"
                  />
                  <Pressable
                    onPress={() => setShowOld((v) => !v)}
                    className="px-3 py-3"
                    hitSlop={8}
                  >
                    <Text className="text-gray-400 text-xs">
                      {showOld ? "CACHER" : "VOIR"}
                    </Text>
                  </Pressable>
                </View>
              </View>

              {/* Nouveau mdp */}
              <View className="mb-4">
                <Text className="text-gray-400 text-xs mb-1.5">
                  Nouveau mot de passe
                </Text>
                <View className="flex-row items-center bg-card-alt rounded-xl border border-border">
                  <TextInput
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="••••••••"
                    placeholderTextColor="#6B7280"
                    secureTextEntry={!showNew}
                    className="flex-1 px-3 py-3 text-white text-sm"
                  />
                  <Pressable
                    onPress={() => setShowNew((v) => !v)}
                    className="px-3 py-3"
                    hitSlop={8}
                  >
                    <Text className="text-gray-400 text-xs">
                      {showNew ? "CACHER" : "VOIR"}
                    </Text>
                  </Pressable>
                </View>
                <StrengthBar password={newPassword} />
              </View>

              {/* Confirmation */}
              <View className="mb-2">
                <Text className="text-gray-400 text-xs mb-1.5">
                  Confirmer le nouveau mot de passe
                </Text>
                <View className="flex-row items-center bg-card-alt rounded-xl border border-border">
                  <TextInput
                    value={confirm}
                    onChangeText={setConfirm}
                    placeholder="••••••••"
                    placeholderTextColor="#6B7280"
                    secureTextEntry={!showConfirm}
                    returnKeyType="done"
                    onSubmitEditing={handleSubmit}
                    className="flex-1 px-3 py-3 text-white text-sm"
                  />
                  <Pressable
                    onPress={() => setShowConfirm((v) => !v)}
                    className="px-3 py-3"
                    hitSlop={8}
                  >
                    <Text className="text-gray-400 text-xs">
                      {showConfirm ? "CACHER" : "VOIR"}
                    </Text>
                  </Pressable>
                </View>
                {confirm && newPassword && confirm !== newPassword && (
                  <Text className="text-red-400 text-xs mt-1">
                    Les mots de passe ne correspondent pas
                  </Text>
                )}
              </View>
            </View>

            <Pressable
              onPress={handleSubmit}
              disabled={isLoading}
              className={`bg-primary rounded-xl py-4 items-center mt-6 ${isLoading ? "opacity-60" : ""}`}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-white font-black italic uppercase tracking-tighter text-sm">
                  MODIFIER LE MOT DE PASSE
                </Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
