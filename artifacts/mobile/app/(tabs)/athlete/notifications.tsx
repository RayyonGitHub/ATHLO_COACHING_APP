import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback } from "react";
import {
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/EmptyState";
import { ShimmerNotifRow } from "@/components/Shimmer";
import { useAthleteNotifications } from "@/hooks/useNotifications";
import { markAllAthleteNotificationsRead } from "@/lib/notifications-api";
import type { AthleteNotification, AthleteNotifType } from "@/lib/types";

// ─── Config ───────────────────────────────────────────────────────────────────

const TYPE_CONFIG: Record<AthleteNotifType, { icon: React.ComponentProps<typeof Ionicons>["name"]; color: string; label: string }> = {
  SEANCE: { icon: "barbell-outline", color: "#FF6B00", label: "Séance" },
  RAPPEL: { icon: "alarm-outline", color: "#F59E0B", label: "Rappel" },
  OBJECTIF: { icon: "trophy-outline", color: "#10B981", label: "Objectif" },
  INFO: { icon: "information-circle-outline", color: "#6B7280", label: "Info" },
};

function formatRelative(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "À l'instant";
  if (mins < 60) return `Il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Il y a ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `Il y a ${days}j`;
  return new Date(dateStr).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

// ─── Notification row ─────────────────────────────────────────────────────────

function NotifRow({ notif, onPress }: { notif: AthleteNotification; onPress: () => void }) {
  const cfg = TYPE_CONFIG[notif.type] ?? TYPE_CONFIG.INFO;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "flex-start",
        backgroundColor: pressed ? "#202020" : notif.est_lu ? "#141414" : "#191919",
        borderRadius: 16,
        borderWidth: 1,
        borderColor: notif.est_lu ? "#1C1C1C" : "#252525",
        borderLeftWidth: notif.est_lu ? 1 : 3,
        borderLeftColor: notif.est_lu ? "#1C1C1C" : cfg.color,
        paddingHorizontal: 14,
        paddingVertical: 13,
        marginBottom: 8,
      })}
    >
      {/* Icon badge */}
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 13,
          backgroundColor: `${cfg.color}18`,
          borderWidth: 1,
          borderColor: `${cfg.color}30`,
          alignItems: "center",
          justifyContent: "center",
          marginRight: 12,
        }}
      >
        <Ionicons name={cfg.icon} size={19} color={cfg.color} />
      </View>

      {/* Content */}
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 5 }}>
          <View
            style={{
              backgroundColor: `${cfg.color}18`,
              borderRadius: 6,
              paddingHorizontal: 7,
              paddingVertical: 2,
              marginRight: 8,
            }}
          >
            <Text style={{ color: cfg.color, fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.3 }}>
              {cfg.label}
            </Text>
          </View>
          <Text style={{ color: "#4B5563", fontSize: 11 }}>{formatRelative(notif.date_creation)}</Text>
        </View>
        <Text
          style={{
            color: notif.est_lu ? "#9CA3AF" : "#F9FAFB",
            fontSize: 13,
            lineHeight: 19,
            fontWeight: notif.est_lu ? "400" : "500",
          }}
        >
          {notif.message}
        </Text>
      </View>
    </Pressable>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function AthleteNotifications() {
  const { notifications, unreadCount, isLoading, error, refetch, markRead } = useAthleteNotifications();

  useFocusEffect(useCallback(() => { void refetch(); }, [refetch]));

  async function handleMarkAllRead() {
    try {
      await markAllAthleteNotificationsRead();
      void refetch();
    } catch {
      // silent
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#121212" }}>
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 24,
          paddingTop: 24,
          paddingBottom: 16,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Pressable
            onPress={() => router.replace("/(tabs)/athlete" as never)}
            hitSlop={8}
            style={({ pressed }) => ({
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor: pressed ? "#252525" : "#1A1A1A",
              borderWidth: 1,
              borderColor: "#2A2A2A",
              alignItems: "center",
              justifyContent: "center",
            })}
          >
            <Ionicons name="arrow-back-outline" size={18} color="#9CA3AF" />
          </Pressable>
          <View>
            <Text
              style={{
                color: "#FFFFFF",
                fontWeight: "900",
                fontStyle: "italic",
                textTransform: "uppercase",
                letterSpacing: -1,
                fontSize: 30,
              }}
            >
              NOTIFICATIONS
            </Text>
            {unreadCount > 0 && (
              <Text style={{ color: "#6B7280", fontSize: 12, marginTop: 2 }}>
                {unreadCount} non lu{unreadCount > 1 ? "es" : "e"}
              </Text>
            )}
          </View>
        </View>

        {unreadCount > 0 && (
          <Pressable
            onPress={handleMarkAllRead}
            style={({ pressed }) => ({
              backgroundColor: pressed ? "#252525" : "#1A1A1A",
              borderWidth: 1,
              borderColor: "#2A2A2A",
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingVertical: 8,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
            })}
          >
            <Ionicons name="checkmark-done-outline" size={14} color="#9CA3AF" />
            <Text style={{ color: "#9CA3AF", fontSize: 12, fontWeight: "600" }}>Tout lire</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        data={isLoading ? [] : notifications}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <NotifRow notif={item} onPress={() => { if (!item.est_lu) markRead(item.id); }} />}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 110 }}
        ListHeaderComponent={
          isLoading ? (
            <View>{Array.from({ length: 5 }, (_, i) => <ShimmerNotifRow key={i} />)}</View>
          ) : null
        }
        ListEmptyComponent={
          !isLoading ? (
            error ? (
              <EmptyState
                icon="⚠️"
                title="Impossible de charger"
                action={{ label: "Réessayer", onPress: refetch }}
              />
            ) : (
              <EmptyState
                icon="🔔"
                title="Aucune notification"
                subtitle="Vos notifications apparaîtront ici"
              />
            )
          ) : null
        }
      />
    </SafeAreaView>
  );
}
