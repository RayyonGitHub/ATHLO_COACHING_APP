import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { AthloCard } from "./AthloCard";

interface Props {
  title: string;
  time: string;
  duration: string;
  athleteName?: string;
  type?: string;
  status?: "upcoming" | "active" | "completed";
  onPress?: () => void;
}

const TYPE_COLORS: Record<string, string> = {
  Strength: "#FF6A00",
  HIIT: "#FF4444",
  Cardio: "#22C55E",
  Yoga: "#8B5CF6",
  Recovery: "#3B82F6",
  Nutrition: "#F59E0B",
};

export function SessionCard({
  title,
  time,
  duration,
  athleteName,
  type = "Strength",
  status = "upcoming",
  onPress,
}: Props) {
  const colors = useColors();
  const typeColor = TYPE_COLORS[type] ?? colors.primary;

  const statusBg =
    status === "active"
      ? `${colors.primary}20`
      : status === "completed"
      ? `${colors.mutedForeground}15`
      : "transparent";

  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
      <AthloCard style={styles.card}>
        <View style={[styles.accent, { backgroundColor: typeColor }]} />
        <View style={styles.body}>
          <View style={styles.row}>
            <View style={[styles.typeBadge, { backgroundColor: `${typeColor}20` }]}>
              <Text style={[styles.typeText, { color: typeColor }]}>{type}</Text>
            </View>
            {status === "active" && (
              <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
                <View style={[styles.dot, { backgroundColor: colors.primary }]} />
                <Text style={[styles.statusText, { color: colors.primary }]}>Live</Text>
              </View>
            )}
          </View>
          <Text style={[styles.title, { color: colors.foreground }]}>{title}</Text>
          {athleteName && (
            <View style={styles.athleteRow}>
              <Feather name="user" size={12} color={colors.mutedForeground} />
              <Text style={[styles.athlete, { color: colors.mutedForeground }]}>
                {athleteName}
              </Text>
            </View>
          )}
          <View style={styles.meta}>
            <View style={styles.metaItem}>
              <Feather name="clock" size={12} color={colors.mutedForeground} />
              <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{time}</Text>
            </View>
            <View style={styles.metaItem}>
              <Feather name="zap" size={12} color={colors.mutedForeground} />
              <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{duration}</Text>
            </View>
          </View>
        </View>
        <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
      </AthloCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 0,
    overflow: "hidden",
    marginBottom: 10,
  },
  accent: { width: 4, alignSelf: "stretch" },
  body: { flex: 1, padding: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  typeText: { fontSize: 11, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  title: { fontSize: 15, fontWeight: "700", fontFamily: "Inter_700Bold", marginBottom: 4 },
  athleteRow: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 8 },
  athlete: { fontSize: 12, fontFamily: "Inter_400Regular" },
  meta: { flexDirection: "row", gap: 14 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 12, fontFamily: "Inter_400Regular" },
});
