import { Link } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Input, PasswordInput } from "@/components/ui/Input";
import { colors, radius, spacing } from "@/components/ui/design-tokens";

type Role = "coach" | "prospect";

interface RegisterResponse {
  message: string;
  user: { id: number; email: string; name: string; role: string };
}

const ROLE_ICONS: Record<Role, React.ComponentProps<typeof Ionicons>["name"]> = {
  coach: "barbell-outline",
  prospect: "search-outline",
};

export default function RegisterScreen() {
  const { login } = useAuth();

  const [role, setRole] = useState<Role>("prospect");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

      await login(email.trim().toLowerCase(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
    } finally {
      setIsLoading(false);
    }
  }

  const roleConfig: { value: Role; label: string; desc: string }[] = [
    { value: "coach",    label: "COACH",   desc: "Je suis entraîneur" },
    { value: "prospect", label: "ATHLÈTE", desc: "Je cherche un coach" },
  ];

  // ─── Mount animation ────────────────────────────────────────────────────────
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 700, useNativeDriver: true }).start();
  }, [anim]);

  const logoOpacity = anim;
  const logoTranslate = anim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] });
  const cardOpacity = anim.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 0, 1] });
  const cardTranslate = anim.interpolate({ inputRange: [0, 1], outputRange: [32, 0] });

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
          {/* ─── Logo block ──────────────────────────────────────────────── */}
          <Animated.View
            style={{
              alignItems: "center",
              marginBottom: spacing.xxl,
              opacity: logoOpacity,
              transform: [{ translateY: logoTranslate }],
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "baseline" }}>
              <Text
                style={{
                  color: colors.textPrimary,
                  fontWeight: "900",
                  fontSize: 52,
                  fontStyle: "italic",
                  textTransform: "uppercase",
                  letterSpacing: -2,
                }}
              >
                ATHL
              </Text>
              <Text
                style={{
                  color: colors.accent,
                  fontWeight: "900",
                  fontSize: 52,
                  fontStyle: "italic",
                  textTransform: "uppercase",
                  letterSpacing: -2,
                }}
              >
                O
              </Text>
            </View>
            <Text
              style={{
                color: colors.textMuted,
                fontSize: 11,
                textTransform: "uppercase",
                letterSpacing: 4,
                marginTop: spacing.xs,
              }}
            >
              FORGE TON FUTUR
            </Text>
            <View
              style={{
                width: "100%",
                height: 1,
                backgroundColor: colors.border,
                marginTop: spacing.xl,
              }}
            />
          </Animated.View>

          {/* ─── Form card ───────────────────────────────────────────────── */}
          <Animated.View
            style={{
              backgroundColor: colors.card,
              borderRadius: 24,
              padding: spacing.xxl,
              borderWidth: 1,
              borderColor: colors.border,
              opacity: cardOpacity,
              transform: [{ translateY: cardTranslate }],
            }}
          >
            {/* Role selector */}
            <View style={{ marginBottom: spacing.xl }}>
              <Text
                style={{
                  color: colors.textSecondary,
                  fontSize: 11,
                  fontWeight: "700",
                  textTransform: "uppercase",
                  letterSpacing: 0.8,
                  marginBottom: spacing.sm,
                }}
              >
                Je suis un(e)
              </Text>
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                {roleConfig.map((r) => {
                  const active = role === r.value;
                  return (
                    <Pressable
                      key={r.value}
                      onPress={() => setRole(r.value)}
                      style={{
                        flex: 1,
                        alignItems: "center",
                        borderRadius: radius.lg,
                        padding: spacing.lg,
                        borderWidth: 1.5,
                        borderColor: active ? colors.accent : colors.border,
                        backgroundColor: active ? colors.accent : colors.card,
                        gap: spacing.xs,
                      }}
                    >
                      <Ionicons
                        name={ROLE_ICONS[r.value]}
                        size={22}
                        color={active ? colors.textPrimary : colors.textSecondary}
                      />
                      <Text
                        style={{
                          color: active ? colors.textPrimary : colors.textSecondary,
                          fontWeight: "900",
                          fontSize: 12,
                          textTransform: "uppercase",
                          letterSpacing: 0.5,
                          fontStyle: "italic",
                        }}
                      >
                        {r.label}
                      </Text>
                      <Text
                        style={{
                          color: active ? "rgba(255,255,255,0.65)" : colors.textMuted,
                          fontSize: 11,
                          textAlign: "center",
                        }}
                      >
                        {r.desc}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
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

            {/* Full name */}
            <Input
              label="Nom complet"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Jean Dupont"
              autoCapitalize="words"
              returnKeyType="next"
              containerStyle={{ marginBottom: spacing.lg }}
            />

            {/* Email */}
            <Input
              label="Adresse email"
              value={email}
              onChangeText={setEmail}
              placeholder="votre@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              returnKeyType="next"
              containerStyle={{ marginBottom: spacing.lg }}
            />

            {/* Password */}
            <PasswordInput
              label="Mot de passe"
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              returnKeyType="done"
              onSubmitEditing={handleRegister}
              containerStyle={{ marginBottom: spacing.xs }}
            />

            <Text
              style={{
                color: colors.textMuted,
                fontSize: 11,
                marginBottom: spacing.xl,
              }}
            >
              Minimum 8 caractères
            </Text>

            {/* Submit */}
            <Button
              label="CRÉER MON COMPTE"
              onPress={handleRegister}
              variant="primary"
              size="lg"
              loading={isLoading}
              fullWidth
            />

            {/* Login link */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "center",
                alignItems: "center",
                marginTop: spacing.xl,
                gap: spacing.xs,
              }}
            >
              <Text style={{ color: colors.textSecondary, fontSize: 14 }}>Déjà un compte ?</Text>
              <Link href="/(auth)/login" asChild>
                <Pressable hitSlop={8}>
                  <Text style={{ color: colors.accent, fontWeight: "700", fontSize: 14 }}>
                    Se connecter
                  </Text>
                </Pressable>
              </Link>
            </View>
          </Animated.View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
