import React, { useEffect, useRef } from "react";
import { Animated, View, type ViewStyle } from "react-native";

// ─── Base shimmer cell ────────────────────────────────────────────────────────

interface ShimmerProps {
  width?: number | `${number}%`;
  height: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function Shimmer({ width = "100%", height, borderRadius = 10, style }: ShimmerProps) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 850, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 850, useNativeDriver: true }),
      ])
    ).start();
  }, [anim]);

  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.55] });

  return (
    <Animated.View
      style={[{ width, height, borderRadius, backgroundColor: "#2A2A2A", opacity }, style]}
    />
  );
}

// ─── Conversation / client row shimmer ────────────────────────────────────────

export function ShimmerRow({ style }: { style?: ViewStyle }) {
  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#161616",
          borderRadius: 18,
          padding: 14,
          marginBottom: 8,
          borderWidth: 1,
          borderColor: "#1C1C1C",
        },
        style,
      ]}
    >
      <Shimmer width={46} height={46} borderRadius={23} style={{ marginRight: 12 }} />
      <View style={{ flex: 1, gap: 8 }}>
        <Shimmer width="55%" height={13} borderRadius={7} />
        <Shimmer width="75%" height={11} borderRadius={6} />
      </View>
    </View>
  );
}

// ─── Notification row shimmer ─────────────────────────────────────────────────

export function ShimmerNotifRow({ style }: { style?: ViewStyle }) {
  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "flex-start",
          backgroundColor: "#161616",
          borderRadius: 16,
          padding: 14,
          marginBottom: 8,
          borderWidth: 1,
          borderColor: "#1C1C1C",
        },
        style,
      ]}
    >
      <Shimmer width={40} height={40} borderRadius={12} style={{ marginRight: 12 }} />
      <View style={{ flex: 1, gap: 8 }}>
        <Shimmer width="40%" height={11} borderRadius={6} />
        <Shimmer width="85%" height={13} borderRadius={7} />
        <Shimmer width="60%" height={11} borderRadius={6} />
      </View>
    </View>
  );
}

// ─── Generic card shimmer ─────────────────────────────────────────────────────

export function ShimmerCard({ height = 88, style }: { height?: number; style?: ViewStyle }) {
  return (
    <View
      style={[
        {
          backgroundColor: "#161616",
          borderRadius: 18,
          padding: 16,
          marginBottom: 8,
          borderWidth: 1,
          borderColor: "#1C1C1C",
          height,
        },
        style,
      ]}
    >
      <Shimmer width="50%" height={13} borderRadius={7} style={{ marginBottom: 10 }} />
      <Shimmer width="70%" height={11} borderRadius={6} />
    </View>
  );
}
