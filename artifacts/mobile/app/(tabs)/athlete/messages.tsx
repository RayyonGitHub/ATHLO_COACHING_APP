import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useMessages } from "@/hooks/useMessages";
import type { Conversation } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatTime(dateStr: string | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (diffDays === 0) {
    return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  }
  if (diffDays < 7) {
    return d.toLocaleDateString("fr-FR", { weekday: "short" });
  }
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase();
}

// ---------------------------------------------------------------------------
// Conversation card
// ---------------------------------------------------------------------------

function ConversationCard({
  item,
  onPress,
}: {
  item: Conversation;
  onPress: () => void;
}) {
  const hasUnread = item.unread_count > 0;
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center bg-card border border-border rounded-2xl px-4 py-3 mb-2"
    >
      <View className="w-10 h-10 rounded-full bg-[#2D2D2D] items-center justify-center mr-3">
        <Text className="text-white font-black text-sm">
          {initials(item.display_name)}
        </Text>
      </View>
      <View className="flex-1 mr-2">
        <View className="flex-row items-center justify-between mb-0.5">
          <Text
            className={`text-sm flex-1 mr-2 ${hasUnread ? "text-white font-bold" : "text-gray-300 font-semibold"}`}
            numberOfLines={1}
          >
            {item.display_name}
          </Text>
          <Text className="text-gray-500 text-xs">
            {formatTime(item.last_message_time)}
          </Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text
            className={`text-xs flex-1 mr-2 ${hasUnread ? "text-gray-300" : "text-gray-500"}`}
            numberOfLines={1}
          >
            {item.last_message || item.subtitle}
          </Text>
          {hasUnread && (
            <View className="bg-primary rounded-full min-w-[18px] h-[18px] items-center justify-center px-1">
              <Text className="text-white text-xs font-black">
                {item.unread_count > 99 ? "99+" : item.unread_count}
              </Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function AthleteMessages() {
  const { conversations, isLoading, error, refetch } = useMessages();
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.display_name.toLowerCase().includes(q) ||
        c.last_message.toLowerCase().includes(q)
    );
  }, [conversations, search]);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="px-6 pt-6 pb-3">
        <Text className="text-white font-black italic uppercase tracking-tighter text-3xl mb-4">
          MESSAGES
        </Text>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher une conversation..."
          placeholderTextColor="#6B7280"
          style={{
            backgroundColor: "#1E1E1E",
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 10,
            color: "#fff",
            fontSize: 14,
            borderWidth: 1,
            borderColor: "#2D2D2D",
          }}
        />
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-white font-semibold mb-2">Impossible de charger</Text>
          <Text className="text-gray-500 text-sm text-center mb-4">{error}</Text>
          <Pressable onPress={refetch} className="bg-primary rounded-xl px-6 py-2">
            <Text className="text-white font-black text-xs uppercase">Réessayer</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <ConversationCard
              item={item}
              onPress={() =>
                router.push(`/(tabs)/athlete/messages/${item.id}` as never)
              }
            />
          )}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
          ListEmptyComponent={
            <View className="items-center py-16">
              <Text className="text-5xl mb-4">💬</Text>
              <Text className="text-white font-semibold mb-1">
                {search ? "Aucun résultat" : "Aucun message"}
              </Text>
              <Text className="text-gray-500 text-sm text-center">
                {search
                  ? "Essayez un autre terme"
                  : "Votre coach vous enverra un message ici"}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
