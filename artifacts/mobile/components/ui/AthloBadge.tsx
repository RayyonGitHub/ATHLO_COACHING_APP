import React from "react";
import { StyleSheet, Text, TextStyle } from "react-native";
import { useColors } from "@/hooks/useColors";

interface Props {
  label: string;
  color?: string;
  style?: TextStyle;
  size?: "sm" | "md";
}

export function AthloBadge({ label, color, style, size = "md" }: Props) {
  const colors = useColors();
  const c = color ?? colors.primary;
  const px = size === "sm" ? 8 : 10;
  const py = size === "sm" ? 3 : 5;
  const fs = size === "sm" ? 10 : 12;

  return (
    <Text
      style={[
        styles.badge,
        {
          color: c,
          backgroundColor: `${c}20`,
          paddingHorizontal: px,
          paddingVertical: py,
          fontSize: fs,
          borderRadius: colors.radius / 2,
        },
        style,
      ]}
    >
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  badge: {
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
    overflow: "hidden",
    alignSelf: "flex-start",
  },
});
