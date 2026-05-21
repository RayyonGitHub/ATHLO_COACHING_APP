import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SideDrawer, type DrawerItem } from "@/components/SideDrawer";
import { DrawerProvider, useDrawer } from "@/context/DrawerContext";
import { useAuth } from "@/context/AuthContext";
import { useUnreadCount } from "@/hooks/useUnreadCount";
import { colors } from "@/components/ui/design-tokens";

type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];

// ─── Tab item ─────────────────────────────────────────────────────────────────

function TabItem({
  icon,
  label,
  focused,
  badge,
}: {
  icon: IoniconsName;
  label: string;
  focused: boolean;
  badge?: number;
}) {
  return (
    <View style={{ alignItems: "center", width: 52, paddingTop: 10 }}>
      {/* Icon + unread badge */}
      <View style={{ position: "relative" }}>
        <Ionicons
          name={icon}
          size={22}
          color={focused ? colors.accent : "#4B5563"}
        />
        {badge && badge > 0 ? (
          <View
            style={{
              position: "absolute",
              top: -4,
              right: -6,
              width: 16,
              height: 16,
              borderRadius: 8,
              backgroundColor: colors.error,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ color: "#fff", fontSize: 9, fontWeight: "700" }}>
              {badge > 9 ? "9+" : String(badge)}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Label — opacity hidden when inactive to preserve layout stability */}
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

      {/* Orange dot indicator */}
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

// ─── Inner layout ─────────────────────────────────────────────────────────────

function CoachTabsWithDrawer() {
  const unreadCount = useUnreadCount();
  const { isOpen, closeDrawer } = useDrawer();
  const { logout } = useAuth();
  const { bottom } = useSafeAreaInsets();

  const COACH_DRAWER_ITEMS: DrawerItem[] = [
    {
      icon: "leaf-outline",
      label: "Nutrition",
      sublabel: "Plans alimentaires clients",
      route: "/(tabs)/coach/nutrition",
      color: "#22C55E",
    },
    {
      icon: "bag-handle-outline",
      label: "Boutique",
      sublabel: "Gérer la boutique",
      route: "/(tabs)/coach/shop",
      color: "#F59E0B",
    },
  ];

  const COACH_BOTTOM_ITEMS: DrawerItem[] = [
    {
      icon: "settings-outline",
      label: "Paramètres",
      sublabel: "Compte & préférences",
      route: "/(tabs)/coach/settings",
      color: "#6B7280",
    },
    {
      icon: "log-out-outline",
      label: "Déconnexion",
      sublabel: "Quitter la session",
      onPress: logout,
      color: "#EF4444",
    },
  ];
  const tabHeight = 64 + bottom;

  return (
    <View style={{ flex: 1 }}>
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
        {/* ── Visible tabs (5) ── */}

        <Tabs.Screen
          name="index"
          options={{
            title: "Dashboard",
            tabBarIcon: ({ focused }) => (
              <TabItem icon="home-outline" label="HOME" focused={focused} />
            ),
          }}
        />

        <Tabs.Screen
          name="clients"
          options={{
            title: "Clients",
            tabBarIcon: ({ focused }) => (
              <TabItem icon="people-outline" label="CLIENTS" focused={focused} />
            ),
          }}
        />

        <Tabs.Screen
          name="programmes"
          options={{
            title: "Programmes",
            tabBarIcon: ({ focused }) => (
              <TabItem icon="layers-outline" label="PROG." focused={focused} />
            ),
          }}
        />

        <Tabs.Screen
          name="calendar"
          options={{
            title: "Calendrier",
            tabBarIcon: ({ focused }) => (
              <TabItem icon="calendar-outline" label="AGENDA" focused={focused} />
            ),
          }}
        />

        <Tabs.Screen
          name="messages"
          options={{
            title: "Messages",
            tabBarIcon: ({ focused }) => (
              <TabItem
                icon="chatbubbles-outline"
                label="MSG"
                focused={focused}
                badge={unreadCount}
              />
            ),
          }}
        />

        {/* ── Hidden routes ── */}
        <Tabs.Screen name="settings"          options={{ href: null }} />
        <Tabs.Screen name="nutrition"         options={{ href: null }} />
        <Tabs.Screen name="shop"              options={{ href: null }} />
        <Tabs.Screen name="exercices"         options={{ href: null }} />
        <Tabs.Screen name="clients/[id]"      options={{ href: null }} />
        <Tabs.Screen name="programmes/[id]"   options={{ href: null }} />
        <Tabs.Screen name="seances/[id]"      options={{ href: null }} />
        <Tabs.Screen name="messages/[id]"     options={{ href: null }} />
        <Tabs.Screen name="notifications"     options={{ href: null }} />
        <Tabs.Screen name="nutrition/builder" options={{ href: null }} />
      </Tabs>

      <SideDrawer
        visible={isOpen}
        onClose={closeDrawer}
        items={COACH_DRAWER_ITEMS}
        bottomItems={COACH_BOTTOM_ITEMS}
        title="EXPLORER"
      />
    </View>
  );
}

// ─── Root export ─────────────────────────────────────────────────────────────

export default function CoachTabLayout() {
  return (
    <DrawerProvider>
      <CoachTabsWithDrawer />
    </DrawerProvider>
  );
}
