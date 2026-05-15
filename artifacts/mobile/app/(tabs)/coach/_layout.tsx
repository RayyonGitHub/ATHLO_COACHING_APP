import { Tabs } from "expo-router";
import React from "react";
import { Text } from "react-native";

import { useUnreadCount } from "@/hooks/useUnreadCount";

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  return (
    <Text
      style={{
        fontSize: 9,
        fontWeight: "900",
        color: focused ? "#FF6B00" : "#6B7280",
        letterSpacing: 0.5,
        textTransform: "uppercase",
        marginTop: 2,
      }}
    >
      {label}
    </Text>
  );
}

export default function CoachTabLayout() {
  const unreadCount = useUnreadCount();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#1E1E1E",
          borderTopColor: "#2D2D2D",
          borderTopWidth: 1,
          height: 60,
          paddingBottom: 8,
        },
        tabBarActiveTintColor: "#FF6B00",
        tabBarInactiveTintColor: "#6B7280",
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ focused }) => (
            <TabIcon label="HOME" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="programmes"
        options={{
          title: "Programmes",
          tabBarIcon: ({ focused }) => (
            <TabIcon label="PROG" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: "Calendrier",
          tabBarIcon: ({ focused }) => (
            <TabIcon label="CAL" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: "Clients",
          tabBarIcon: ({ focused }) => (
            <TabIcon label="CLIENTS" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: "Messages",
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
          tabBarBadgeStyle: { backgroundColor: "#EF4444", fontSize: 9 },
          tabBarIcon: ({ focused }) => (
            <TabIcon label="MSG" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="nutrition"
        options={{
          title: "Nutrition",
          tabBarIcon: ({ focused }) => (
            <TabIcon label="NUTRI" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: "Boutique",
          tabBarIcon: ({ focused }) => (
            <TabIcon label="SHOP" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Paramètres",
          tabBarIcon: ({ focused }) => (
            <TabIcon label="PARAM" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen name="exercices" options={{ href: null }} />
      <Tabs.Screen name="clients/[id]" options={{ href: null }} />
      <Tabs.Screen name="programmes/[id]" options={{ href: null }} />
      <Tabs.Screen name="seances/[id]" options={{ href: null }} />
      <Tabs.Screen name="messages/[id]" options={{ href: null }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
      <Tabs.Screen name="nutrition/builder" options={{ href: null }} />
    </Tabs>
  );
}
