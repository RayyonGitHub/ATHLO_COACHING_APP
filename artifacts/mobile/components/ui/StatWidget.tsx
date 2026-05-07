import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { AthloCard } from "./AthloCard";

interface Props {
  label: string;
  value: string;
  subtext?: string;
  icon: keyof typeof Feather.glyphMap;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
  accent?: boolean;
}

export function StatWidget({
  label,
  value,
  subtext,
  icon,
  trend,
  trendValue,
  accent = false,
}: Props) {
  const colors = useColors();

  const trendColor =
    trend === "up" ? "#22C55E" : trend === "down" ? colors.destructive : colors.mutedForeground;
  const trendIcon = trend === "up" ? "trending-up" : trend === "down" ? "trending-down" : "minus";

  return (
    <AthloCard style={styles.card} glow={accent}>
      <View style={styles.row}>
        <View
          style={[
            styles.iconBg,
            {
              backgroundColor: accent
                ? `${colors.primary}22`
                : `${colors.mutedForeground}15`,
            },
          ]}
        >
          <Feather
            name={icon}
            size={18}
            color={accent ? colors.primary : colors.mutedForeground}
          />
        </View>
        {trend && trendValue && (
          <View style={[styles.trend, { backgroundColor: `${trendColor}15` }]}>
            <Feather name={trendIcon} size={11} color={trendColor} />
            <Text style={[styles.trendText, { color: trendColor }]}>
              {trendValue}
            </Text>
          </View>
        )}
      </View>
      <Text style={[styles.value, { color: colors.foreground }]}>{value}</Text>
      <Text style={[styles.label, { color: colors.mutedForeground }]}>
        {label}
      </Text>
      {subtext && (
        <Text style={[styles.subtext, { color: colors.mutedForeground }]}>
          {subtext}
        </Text>
      )}
    </AthloCard>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 140 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  iconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  trend: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
  },
  trendText: { fontSize: 11, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  value: {
    fontSize: 28,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.3,
  },
  subtext: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
});
