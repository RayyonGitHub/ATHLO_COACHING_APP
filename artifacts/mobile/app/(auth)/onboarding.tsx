import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AthloButton } from "@/components/ui/AthloButton";
import { useAuth, UserType } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

const ROLES = [
  {
    type: "coach" as UserType,
    icon: "award" as const,
    title: "I'm a Coach",
    description: "Manage clients, create programs, and grow your coaching business",
    perks: ["Client management", "Program builder", "Revenue tracking"],
  },
  {
    type: "client" as UserType,
    icon: "activity" as const,
    title: "I'm an Athlete",
    description: "Follow personalized programs and connect with elite coaches",
    perks: ["Personalized plans", "Progress tracking", "Coach marketplace"],
  },
];

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { setUserType } = useAuth();
  const [selected, setSelected] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleContinue() {
    if (!selected) return;
    setLoading(true);
    await setUserType(selected);
    router.replace("/(tabs)");
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={["#FF6A0010", "#0B0B0F"]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.content, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 40 }]}>
        <Text style={[styles.heading, { color: colors.foreground }]}>What's your role?</Text>
        <Text style={[styles.sub, { color: colors.mutedForeground }]}>
          We'll personalize your experience based on how you use ATHLO
        </Text>

        <View style={styles.cards}>
          {ROLES.map((role) => {
            const isSelected = selected === role.type;
            return (
              <Pressable
                key={role.type}
                onPress={() => setSelected(role.type)}
                style={[
                  styles.roleCard,
                  {
                    backgroundColor: isSelected ? `${colors.primary}15` : colors.card,
                    borderColor: isSelected ? colors.primary : colors.border,
                    borderWidth: 2,
                  },
                ]}
              >
                <View
                  style={[
                    styles.roleIcon,
                    {
                      backgroundColor: isSelected
                        ? `${colors.primary}25`
                        : `${colors.mutedForeground}15`,
                    },
                  ]}
                >
                  <Feather
                    name={role.icon}
                    size={28}
                    color={isSelected ? colors.primary : colors.mutedForeground}
                  />
                </View>
                <Text style={[styles.roleTitle, { color: colors.foreground }]}>
                  {role.title}
                </Text>
                <Text style={[styles.roleDesc, { color: colors.mutedForeground }]}>
                  {role.description}
                </Text>
                <View style={styles.perks}>
                  {role.perks.map((p) => (
                    <View key={p} style={styles.perkRow}>
                      <Feather
                        name="check-circle"
                        size={13}
                        color={isSelected ? colors.primary : colors.mutedForeground}
                      />
                      <Text style={[styles.perkText, { color: isSelected ? colors.foreground : colors.mutedForeground }]}>
                        {p}
                      </Text>
                    </View>
                  ))}
                </View>
                {isSelected && (
                  <View style={[styles.checkMark, { backgroundColor: colors.primary }]}>
                    <Feather name="check" size={14} color="#FFF" />
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>

        <AthloButton
          title="Get Started"
          onPress={handleContinue}
          loading={loading}
          disabled={!selected}
          fullWidth
          size="lg"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 24 },
  heading: { fontSize: 28, fontWeight: "700", fontFamily: "Inter_700Bold", marginBottom: 10 },
  sub: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22, marginBottom: 32 },
  cards: { flex: 1, gap: 16, marginBottom: 32 },
  roleCard: {
    borderRadius: 20,
    padding: 22,
    position: "relative",
    overflow: "hidden",
  },
  roleIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  roleTitle: { fontSize: 20, fontWeight: "700", fontFamily: "Inter_700Bold", marginBottom: 8 },
  roleDesc: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18, marginBottom: 16 },
  perks: { gap: 8 },
  perkRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  perkText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  checkMark: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
});
