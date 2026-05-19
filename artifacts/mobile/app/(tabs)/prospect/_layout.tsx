import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/components/ui/design-tokens";

type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];

// ─── Tab item ─────────────────────────────────────────────────────────────────

function TabItem({
  icon,
  label,
  focused,
}: {
  icon: IoniconsName;
  label: string;
  focused: boolean;
}) {
  return (
    <View style={{ alignItems: "center", width: 52, paddingTop: 10 }}>
      <Ionicons
        name={icon}
        size={22}
        color={focused ? colors.accent : "#4B5563"}
      />

      <Text
        style={{
          color: focused ? "#FFFFFF" : "#4B5563",
          fontSize: 10,
          fontWeight: "500",
          marginTop: 3,
          letterSpacing: 0.3,
        }}
      >
        {label}
      </Text>

      <View
        style={{
          width: 4,
          height: 4,
          borderRadius: 2,
          backgroundColor: colors.accent,
          marginTop: 2,
          opacity: focused ? 1 : 0,
        }}
      />
    </View>
  );
}

// ─── Layout ───────────────────────────────────────────────────────────────────

export default function ProspectTabLayout() {
  const { bottom } = useSafeAreaInsets();
  const tabHeight = 64 + bottom;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: "#0F0F0F",
          borderTopWidth: 1,
          borderTopColor: "#1E1E1E",
          height: tabHeight,
          paddingBottom: bottom,
          paddingTop: 0,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: "#4B5563",
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Découvrir",
          tabBarIcon: ({ focused }) => (
            <TabItem icon="search-outline" label="DÉCOUVRIR" focused={focused} />
          ),
        }}
      />

      <Tabs.Screen
        name="settings"
        options={{
          title: "Paramètres",
          tabBarIcon: ({ focused }) => (
            <TabItem icon="settings-outline" label="PARAM." focused={focused} />
          ),
        }}
      />

      {/* ── Hidden routes ── */}
      <Tabs.Screen name="devis"    options={{ href: null }} />
      <Tabs.Screen name="salles"   options={{ href: null }} />
      <Tabs.Screen name="checkout" options={{ href: null }} />
    </Tabs>
  );
}
