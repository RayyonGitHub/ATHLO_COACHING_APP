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
      style={{ position: "relative", padding: 4 }}
    >
      <Text style={{ fontSize: 22 }}>🔔</Text>
      {count > 0 && (
        <View
          style={{
            position: "absolute",
            top: 0,
            right: 0,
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
