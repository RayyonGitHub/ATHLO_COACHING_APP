import { useFocusEffect } from "expo-router";
import React, { useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAthleteNotifications } from "@/hooks/useNotifications";
import { markAllAthleteNotificationsRead } from "@/lib/notifications-api";
import type { AthleteNotification, AthleteNotifType } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const TYPE_CONFIG: Record<AthleteNotifType, { emoji: string; color: string; label: string }> = {
  SEANCE: { emoji: "🏋️", color: "#FF6B00", label: "Séance" },
  RAPPEL: { emoji: "⏰", color: "#F59E0B", label: "Rappel" },
  OBJECTIF: { emoji: "🎯", color: "#10B981", label: "Objectif" },
  INFO: { emoji: "ℹ️", color: "#6B7280", label: "Info" },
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

function NotifRow({ notif }: { notif: AthleteNotification }) {
  const cfg = TYPE_CONFIG[notif.type] ?? TYPE_CONFIG.INFO;
  return (
    <View
      style={{
        backgroundColor: notif.est_lu ? "#1E1E1E" : "#252525",
        borderRadius: 16,
        borderWidth: 1,
        borderColor: notif.est_lu ? "#2D2D2D" : "#3D3D3D",
        paddingHorizontal: 16,
        paddingVertical: 12,
        marginBottom: 8,
        flexDirection: "row",
        alignItems: "flex-start",
      }}
    >
      {!notif.est_lu && (
        <View
          style={{
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: cfg.color,
            marginTop: 6,
            marginRight: 10,
          }}
        />
      )}
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: cfg.color + "22",
          alignItems: "center",
          justifyContent: "center",
          marginRight: 12,
        }}
      >
        <Text style={{ fontSize: 18 }}>{cfg.emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
          <View
            style={{
              backgroundColor: cfg.color + "22",
              borderRadius: 6,
              paddingHorizontal: 6,
              paddingVertical: 2,
              marginRight: 8,
            }}
          >
            <Text style={{ color: cfg.color, fontSize: 10, fontWeight: "700" }}>{cfg.label}</Text>
          </View>
          <Text style={{ color: "#6B7280", fontSize: 11 }}>{formatRelative(notif.date_creation)}</Text>
        </View>
        <Text
          style={{
            color: notif.est_lu ? "#D1D5DB" : "#fff",
            fontSize: 13,
            lineHeight: 18,
            fontWeight: notif.est_lu ? "400" : "600",
          }}
        >
          {notif.message}
        </Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function AthleteNotifications() {
  const { notifications, unreadCount, isLoading, error, refetch } = useAthleteNotifications();

  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch])
  );

  async function handleMarkAllRead() {
    try {
      await markAllAthleteNotificationsRead();
      void refetch();
    } catch {
      // silent
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-6 pt-6 pb-3">
        <View>
          <Text className="text-white font-black italic uppercase tracking-tighter text-3xl">
            NOTIFICATIONS
          </Text>
          {unreadCount > 0 && (
            <Text className="text-gray-500 text-sm mt-0.5">
              {unreadCount} non lu{unreadCount > 1 ? "es" : "e"}
            </Text>
          )}
        </View>
        {unreadCount > 0 && (
          <Pressable
            onPress={handleMarkAllRead}
            className="bg-card-alt border border-border rounded-xl px-3 py-2"
          >
            <Text className="text-gray-400 text-xs font-semibold">Tout lire</Text>
          </Pressable>
        )}
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-white font-semibold mb-2">Impossible de charger</Text>
          <Pressable onPress={refetch} className="bg-primary rounded-xl px-6 py-2 mt-2">
            <Text className="text-white font-black text-xs uppercase">Réessayer</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <NotifRow notif={item} />}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
          ListEmptyComponent={
            <View className="items-center py-16">
              <Text className="text-5xl mb-4">🔔</Text>
              <Text className="text-white font-semibold mb-1">Aucune notification</Text>
              <Text className="text-gray-500 text-sm text-center">
                Vos notifications apparaîtront ici
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
