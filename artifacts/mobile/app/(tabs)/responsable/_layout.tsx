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
    <View style={{ alignItems: "center", width: 56, paddingTop: 10 }}>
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

export default function ResponsableLayout() {
  const { bottom } = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#0E0E12",
          borderTopWidth: 1,
          borderTopColor: "#1F1F25",
          height: 60 + bottom,
          paddingBottom: bottom,
        },
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabItem icon="grid-outline" label="Dashboard" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="planning"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabItem icon="calendar-outline" label="Planning" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="coachs"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabItem icon="people-outline" label="Coachs" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabItem icon="bar-chart-outline" label="Stats" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabItem icon="settings-outline" label="Paramètres" focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}
