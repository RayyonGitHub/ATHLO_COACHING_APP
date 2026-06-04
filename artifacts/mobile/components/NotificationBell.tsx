import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Pressable, Text, View } from "react-native";

interface Props {
  count: number;
  target: string;
}

export function NotificationBell({ count, target }: Props) {
  return (
    <Pressable
      onPress={() => router.push(target as never)}
      hitSlop={12}
      style={{
        position: "relative",
        width: 38,
        height: 38,
        borderRadius: 12,
        backgroundColor: "#1A1A1A",
        borderWidth: 1,
        borderColor: "#2A2A2A",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Ionicons name="notifications-outline" size={19} color="#F9FAFB" />
      {count > 0 && (
        <View
          style={{
            position: "absolute",
            top: -4,
            right: -4,
            backgroundColor: "#EF4444",
            borderRadius: 8,
            minWidth: 16,
            height: 16,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 3,
          }}
        >
          <Text style={{ color: "#fff", fontSize: 9, fontWeight: "900" }}>
            {count > 99 ? "99+" : count}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
