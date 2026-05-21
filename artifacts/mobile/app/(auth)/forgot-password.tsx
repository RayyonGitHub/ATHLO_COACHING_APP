import { Link } from "expo-router";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { colors, radius, spacing } from "@/components/ui/design-tokens";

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
        body: JSON.stringify({ email: email.trim().toLowerCase(), platform: "mobile" }),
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
      style={{ flex: 1, backgroundColor: colors.bgDeep }}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            paddingHorizontal: spacing.xl,
            paddingVertical: spacing.xxxl,
          }}
        >
          {submitted ? (
            /* ─── Success state ────────────────────────────────────────── */
            <View
              style={{
                backgroundColor: colors.card,
                borderRadius: 24,
                padding: spacing.xxl,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: "center",
              }}
            >
              <View
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: radius.full,
                  backgroundColor: "rgba(34,197,94,0.10)",
                  borderWidth: 1,
                  borderColor: "rgba(34,197,94,0.25)",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: spacing.xl,
                }}
              >
                <Ionicons name="checkmark-circle" size={44} color={colors.success} />
              </View>

              <Text
                style={{
                  color: colors.textPrimary,
                  fontWeight: "900",
                  fontSize: 20,
                  textTransform: "uppercase",
                  fontStyle: "italic",
                  letterSpacing: -0.5,
                  textAlign: "center",
                  marginBottom: spacing.md,
                }}
              >
                Email envoyé !
              </Text>

              <Text
                style={{
                  color: colors.textSecondary,
                  fontSize: 14,
                  textAlign: "center",
                  lineHeight: 21,
                  marginBottom: spacing.xxl,
                }}
              >
                Si un compte existe pour cette adresse, vous recevrez un email
                contenant un lien pour réinitialiser votre mot de passe.
              </Text>

              <Link href="/(auth)/login" asChild>
                <Pressable
                  style={{
                    backgroundColor: colors.accent,
                    borderRadius: radius.md,
                    paddingVertical: spacing.lg,
                    alignItems: "center",
                    width: "100%",
                  }}
                >
                  <Text
                    style={{
                      color: colors.textPrimary,
                      fontWeight: "900",
                      fontSize: 15,
                      textTransform: "uppercase",
                      letterSpacing: 1.2,
                    }}
                  >
                    RETOUR À LA CONNEXION
                  </Text>
                </Pressable>
              </Link>
            </View>
          ) : (
            /* ─── Form state ───────────────────────────────────────────── */
            <View
              style={{
                backgroundColor: colors.card,
                borderRadius: 24,
                padding: spacing.xxl,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              {/* Centered icon + title + subtitle */}
              <View style={{ alignItems: "center", marginBottom: spacing.xxl }}>
                <View
                  style={{
                    width: 88,
                    height: 88,
                    borderRadius: radius.full,
                    backgroundColor: "rgba(255,107,0,0.08)",
                    borderWidth: 1,
                    borderColor: "rgba(255,107,0,0.20)",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: spacing.xl,
                  }}
                >
                  <Ionicons name="lock-closed-outline" size={36} color={colors.accent} />
                </View>

                <Text
                  style={{
                    color: colors.textPrimary,
                    fontWeight: "900",
                    fontSize: 20,
                    textTransform: "uppercase",
                    fontStyle: "italic",
                    letterSpacing: -0.5,
                    textAlign: "center",
                    marginBottom: spacing.sm,
                  }}
                >
                  MOT DE PASSE OUBLIÉ
                </Text>

                <Text
                  style={{
                    color: colors.textSecondary,
                    fontSize: 14,
                    textAlign: "center",
                    lineHeight: 21,
                  }}
                >
                  Entrez votre adresse email pour recevoir un lien de réinitialisation.
                </Text>
              </View>

              {/* Error banner */}
              {error ? (
                <View
                  style={{
                    backgroundColor: "rgba(239,68,68,0.10)",
                    borderWidth: 1,
                    borderColor: "rgba(239,68,68,0.35)",
                    borderRadius: 12,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm + 2,
                    marginBottom: spacing.lg,
                    flexDirection: "row",
                    alignItems: "flex-start",
                    gap: spacing.sm,
                  }}
                >
                  <Ionicons name="alert-circle-outline" size={16} color="#FCA5A5" />
                  <Text style={{ color: "#FCA5A5", fontSize: 13, flex: 1, lineHeight: 18 }}>
                    {error}
                  </Text>
                </View>
              ) : null}

              {/* Email */}
              <Input
                label="Adresse email"
                value={email}
                onChangeText={setEmail}
                placeholder="votre@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                containerStyle={{ marginBottom: spacing.xl }}
              />

              {/* Submit */}
              <Button
                label="ENVOYER LE LIEN"
                onPress={handleSubmit}
                variant="primary"
                size="lg"
                loading={isLoading}
                fullWidth
              />

              {/* Back to login */}
              <Link href="/(auth)/login" asChild>
                <Pressable
                  style={{
                    alignItems: "center",
                    paddingVertical: spacing.md,
                    marginTop: spacing.sm,
                  }}
                >
                  <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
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
