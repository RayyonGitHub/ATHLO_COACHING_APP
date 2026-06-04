import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useCoachNotifications } from "@/hooks/useNotifications";
import { markAllCoachNotificationsRead } from "@/lib/notifications-api";
import type { CoachNotification, CoachNotifType } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const TYPE_CONFIG: Record<CoachNotifType, { emoji: string; color: string; label: string }> = {
  INSCRIPTION: { emoji: "✅", color: "#10B981", label: "Inscription" },
  DESINSCRIPTION: { emoji: "🚪", color: "#EF4444", label: "Désinscription" },
  ANNULATION: { emoji: "❌", color: "#EF4444", label: "Annulation" },
  MODIFICATION: { emoji: "✏️", color: "#F59E0B", label: "Modification" },
  INFO: { emoji: "ℹ️", color: "#6B7280", label: "Info" },
  PAIEMENT: { emoji: "💳", color: "#FF6B00", label: "Paiement" },
};

const TYPE_ICONS: Record<CoachNotifType, React.ComponentProps<typeof Ionicons>["name"]> = {
  INSCRIPTION: "checkmark-circle-outline",
  DESINSCRIPTION: "exit-outline",
  ANNULATION: "close-circle-outline",
  MODIFICATION: "create-outline",
  INFO: "information-circle-outline",
  PAIEMENT: "card-outline",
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

function NotifRow({ notif, onPress }: { notif: CoachNotification; onPress: () => void }) {
  const cfg = TYPE_CONFIG[notif.type] ?? TYPE_CONFIG.INFO;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: pressed ? "#2A2A2A" : notif.est_lu ? "#1E1E1E" : "#252525",
        borderRadius: 16,
        borderWidth: 1,
        borderColor: notif.est_lu ? "#2D2D2D" : "#3D3D3D",
        paddingHorizontal: 16,
        paddingVertical: 12,
        marginBottom: 8,
        flexDirection: "row",
        alignItems: "flex-start",
      })}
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
          marginLeft: notif.est_lu ? 0 : 0,
        }}
      >
        <Ionicons name={TYPE_ICONS[notif.type] ?? TYPE_ICONS.INFO} size={19} color={cfg.color} />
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
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function CoachNotifications() {
  const { notifications, unreadCount, isLoading, error, refetch, markRead } = useCoachNotifications();

  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch])
  );

  async function handleMarkAllRead() {
    try {
      await markAllCoachNotificationsRead();
      void refetch();
    } catch {
      // silent
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-6 pt-6 pb-3">
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => router.replace("/(tabs)/coach" as never)}
            hitSlop={8}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor: "#1A1A1A",
              borderWidth: 1,
              borderColor: "#2A2A2A",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="arrow-back-outline" size={18} color="#9CA3AF" />
          </Pressable>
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
          renderItem={({ item }) => <NotifRow notif={item} onPress={() => { if (!item.est_lu) markRead(item.id); }} />}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
          ListEmptyComponent={
            <View className="items-center py-16">
              <Text className="text-5xl mb-4">🔔</Text>
              <Text className="text-white font-semibold mb-1">Aucune notification</Text>
              <Text className="text-gray-500 text-sm text-center">
                Les activités de vos athlètes apparaîtront ici
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
