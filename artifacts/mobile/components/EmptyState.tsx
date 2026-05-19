import React from "react";
import { Pressable, Text, View } from "react-native";

interface EmptyStateProps {
  icon: string;
  title: string;
  subtitle?: string;
  action?: { label: string; onPress: () => void };
}

export function EmptyState({ icon, title, subtitle, action }: EmptyStateProps) {
  return (
    <View style={{ alignItems: "center", paddingVertical: 64, paddingHorizontal: 32 }}>
      <View
        style={{
          width: 76,
          height: 76,
          borderRadius: 22,
          backgroundColor: "rgba(255,107,0,0.08)",
          borderWidth: 1,
          borderColor: "rgba(255,107,0,0.18)",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 18,
        }}
      >
        <Text style={{ fontSize: 34 }}>{icon}</Text>
      </View>

      <Text
        style={{
          color: "#F9FAFB",
          fontWeight: "800",
          fontSize: 16,
          textAlign: "center",
          marginBottom: 6,
        }}
      >
        {title}
      </Text>

      {subtitle ? (
        <Text
          style={{
            color: "#6B7280",
            fontSize: 13,
            textAlign: "center",
            lineHeight: 19,
            marginBottom: action ? 20 : 0,
          }}
        >
          {subtitle}
        </Text>
      ) : null}

      {action ? (
        <Pressable
          onPress={action.onPress}
          style={({ pressed }) => ({
            backgroundColor: pressed
              ? "rgba(255,107,0,0.18)"
              : "rgba(255,107,0,0.1)",
            borderWidth: 1,
            borderColor: "rgba(255,107,0,0.3)",
            borderRadius: 14,
            paddingHorizontal: 22,
            paddingVertical: 10,
          })}
        >
          <Text
            style={{
              color: "#FF6B00",
              fontWeight: "700",
              fontSize: 13,
              textTransform: "uppercase",
              letterSpacing: 0.4,
            }}
          >
            {action.label}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
