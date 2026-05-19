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
import { colors, spacing } from "@/components/ui/design-tokens";

export default function LoginScreen() {
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
            {/* Wordmark — "ATHL" white + "O" orange */}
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

            {/* Tagline */}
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

            {/* Divider */}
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
              returnKeyType="next"
              containerStyle={{ marginBottom: spacing.lg }}
            />

            {/* Password */}
            <PasswordInput
              label="Mot de passe"
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              autoComplete="password"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />

            {/* Forgot password — right-aligned */}
            <View style={{ alignItems: "flex-end", marginTop: spacing.sm, marginBottom: spacing.xl }}>
              <Link href="/(auth)/forgot-password" asChild>
                <Pressable hitSlop={8}>
                  <Text
                    style={{
                      color: colors.textSecondary,
                      fontSize: 13,
                      textDecorationLine: "underline",
                    }}
                  >
                    Mot de passe oublié ?
                  </Text>
                </Pressable>
              </Link>
            </View>

            {/* Submit */}
            <Button
              label="SE CONNECTER"
              onPress={handleLogin}
              variant="primary"
              size="lg"
              loading={isLoading}
              fullWidth
            />

            {/* OU divider */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.md,
                marginVertical: spacing.xl,
              }}
            >
              <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
              <Text
                style={{
                  color: colors.textMuted,
                  fontSize: 12,
                  fontWeight: "700",
                  letterSpacing: 1,
                }}
              >
                OU
              </Text>
              <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
            </View>

            {/* Register link */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "center",
                alignItems: "center",
                gap: spacing.xs,
              }}
            >
              <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
                Pas encore de compte ?
              </Text>
              <Link href="/(auth)/register" asChild>
                <Pressable hitSlop={8}>
                  <Text style={{ color: colors.accent, fontWeight: "700", fontSize: 14 }}>
                    S'inscrire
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
