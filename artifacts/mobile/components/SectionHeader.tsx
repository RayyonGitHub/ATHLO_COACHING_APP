import React from "react";
import { Text, View } from "react-native";

interface Props {
  title: string;
  /** Optional right-side element (e.g. a "See all" link). */
  right?: React.ReactNode;
}

/**
 * Consistent section header used across all screens.
 * Left accent bar + bold italic uppercase label, inspired by Nike Training Club.
 */
export function SectionHeader({ title, right }: Props) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <View
          style={{
            width: 3,
            height: 16,
            backgroundColor: "#FF6B00",
            borderRadius: 2,
            marginRight: 8,
          }}
        />
        <Text
          style={{
            color: "#FFFFFF",
            fontWeight: "900",
            fontSize: 13,
            textTransform: "uppercase",
            letterSpacing: 0.4,
            fontStyle: "italic",
          }}
        >
          {title}
        </Text>
      </View>
      {right ?? null}
    </View>
  );
}
