import { Tabs } from "expo-router";
import React from "react";
import { Text } from "react-native";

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

export default function ProspectTabLayout() {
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
          title: "Découvrir",
          tabBarIcon: ({ focused }) => (
            <TabIcon label="DÉCOUVRIR" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="devis"
        options={{
          title: "Devis",
          tabBarIcon: ({ focused }) => (
            <TabIcon label="DEVIS" focused={focused} />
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
      {/* Screens cachés du tab bar */}
      <Tabs.Screen
        name="salles"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="checkout"
        options={{ href: null }}
      />
    </Tabs>
  );
}
