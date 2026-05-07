import React from "react";
import { StyleSheet, Text, View, ViewStyle } from "react-native";
import { useColors } from "@/hooks/useColors";

interface Props {
  value: number;
  label?: string;
  sublabel?: string;
  color?: string;
  style?: ViewStyle;
  height?: number;
  showPercent?: boolean;
}

export function AthloProgressBar({
  value,
  label,
  sublabel,
  color,
  style,
  height = 6,
  showPercent = false,
}: Props) {
  const colors = useColors();
  const barColor = color ?? colors.primary;
  const pct = Math.min(100, Math.max(0, value));

  return (
    <View style={[styles.container, style]}>
      {(label || showPercent) && (
        <View style={styles.row}>
          {label && (
            <Text style={[styles.label, { color: colors.foreground }]}>{label}</Text>
          )}
          <View style={styles.rightRow}>
            {sublabel && (
              <Text style={[styles.sub, { color: colors.mutedForeground }]}>{sublabel}</Text>
            )}
            {showPercent && (
              <Text style={[styles.pct, { color: barColor }]}>{pct}%</Text>
            )}
          </View>
        </View>
      )}
      <View style={[styles.track, { backgroundColor: colors.muted, height }]}>
        <View
          style={[
            styles.fill,
            {
              width: `${pct}%`,
              backgroundColor: barColor,
              height,
              shadowColor: barColor,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.5,
              shadowRadius: 4,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rightRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  label: { fontSize: 13, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  sub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  pct: { fontSize: 13, fontWeight: "700", fontFamily: "Inter_700Bold" },
  track: { borderRadius: 99, overflow: "hidden" },
  fill: { borderRadius: 99 },
});
