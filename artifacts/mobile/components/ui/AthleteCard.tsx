import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { AthloCard } from "./AthloCard";
import { AthloProgressBar } from "./AthloProgressBar";

interface Props {
  name: string;
  plan?: string;
  progress?: number;
  nextSession?: string;
  status?: "active" | "inactive" | "new";
  onPress?: () => void;
  initials?: string;
  avatarColor?: string;
}

const AVATAR_COLORS = ["#FF6A00", "#8B5CF6", "#22C55E", "#3B82F6", "#F59E0B", "#EF4444"];

export function AthleteCard({
  name,
  plan,
  progress,
  nextSession,
  status = "active",
  onPress,
  initials,
  avatarColor,
}: Props) {
  const colors = useColors();
  const aColor =
    avatarColor ?? AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
  const initText = initials ?? name.slice(0, 2).toUpperCase();

  const statusColor =
    status === "active"
      ? "#22C55E"
      : status === "new"
      ? colors.primary
      : colors.mutedForeground;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
      <AthloCard style={styles.card}>
        <View style={styles.top}>
          <View style={[styles.avatar, { backgroundColor: `${aColor}20` }]}>
            <Text style={[styles.initials, { color: aColor }]}>{initText}</Text>
          </View>
          <View style={styles.info}>
            <Text style={[styles.name, { color: colors.foreground }]}>{name}</Text>
            {plan && (
              <Text style={[styles.plan, { color: colors.mutedForeground }]}>{plan}</Text>
            )}
          </View>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
        </View>
        {progress !== undefined && (
          <AthloProgressBar
            value={progress}
            label="Progress"
            showPercent
            style={{ marginTop: 14 }}
          />
        )}
        {nextSession && (
          <View style={styles.sessionRow}>
            <Feather name="calendar" size={12} color={colors.mutedForeground} />
            <Text style={[styles.session, { color: colors.mutedForeground }]}>
              Next: {nextSession}
            </Text>
          </View>
        )}
      </AthloCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 10 },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: { fontSize: 16, fontWeight: "700", fontFamily: "Inter_700Bold" },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  plan: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  sessionRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 },
  session: { fontSize: 12, fontFamily: "Inter_400Regular" },
});
