import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/EmptyState";
import { SearchBar } from "@/components/SearchBar";
import { ShimmerRow } from "@/components/Shimmer";
import { useMessages } from "@/hooks/useMessages";
import type { Conversation } from "@/lib/types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(dateStr: string | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (diffDays === 0) return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  if (diffDays < 7) return d.toLocaleDateString("fr-FR", { weekday: "short" });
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

const AVATAR_COLORS = ["#6366F1", "#22C55E", "#F59E0B", "#EC4899", "#14B8A6", "#8B5CF6"];

function avatarColor(name: string): string {
  const code = name.charCodeAt(0) + (name.charCodeAt(1) ?? 0);
  return AVATAR_COLORS[code % AVATAR_COLORS.length] ?? "#6366F1";
}

// ─── Conversation card ────────────────────────────────────────────────────────

function ConversationCard({
  item,
  onPress,
}: {
  item: Conversation;
  onPress: () => void;
}) {
  const hasUnread = item.unread_count > 0;
  const ini = initials(item.display_name);
  const accentColor = avatarColor(item.display_name);
  const preview = item.last_message === "Vu" && !hasUnread ? item.subtitle : item.last_message || item.subtitle;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: pressed ? "#1E1E1E" : hasUnread ? "#191919" : "#141414",
        borderRadius: 18,
        paddingHorizontal: 14,
        paddingVertical: 13,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: hasUnread ? "#2A2A2A" : "#1A1A1A",
        borderLeftWidth: hasUnread ? 3 : 1,
        borderLeftColor: hasUnread ? "#FF6B00" : "#1A1A1A",
      })}
    >
      {/* Avatar */}
      <View
        style={{
          width: 46,
          height: 46,
          borderRadius: 23,
          backgroundColor: `${accentColor}1A`,
          borderWidth: 1.5,
          borderColor: `${accentColor}40`,
          alignItems: "center",
          justifyContent: "center",
          marginRight: 13,
        }}
      >
        <Text style={{ color: accentColor, fontWeight: "900", fontSize: 15 }}>{ini}</Text>
      </View>

      {/* Content */}
      <View style={{ flex: 1, marginRight: 8 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 3 }}>
          <Text
            style={{
              color: hasUnread ? "#FFFFFF" : "#D1D5DB",
              fontWeight: hasUnread ? "700" : "500",
              fontSize: 14,
              flex: 1,
              marginRight: 8,
            }}
            numberOfLines={1}
          >
            {item.display_name}
          </Text>
          <Text style={{ color: "#4B5563", fontSize: 11 }}>
            {formatTime(item.last_message_time)}
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text
            style={{
              color: hasUnread ? "#9CA3AF" : "#4B5563",
              fontSize: 12,
              flex: 1,
              marginRight: 8,
            }}
            numberOfLines={1}
          >
            {preview}
          </Text>
          {hasUnread && (
            <View
              style={{
                backgroundColor: "#FF6B00",
                borderRadius: 10,
                minWidth: 20,
                height: 20,
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: 5,
              }}
            >
              <Text style={{ color: "#fff", fontSize: 11, fontWeight: "900" }}>
                {item.unread_count > 99 ? "99+" : item.unread_count}
              </Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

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
    <SafeAreaView style={{ flex: 1, backgroundColor: "#121212" }}>
      <View style={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 12 }}>
        <Text
          style={{
            color: "#FFFFFF",
            fontWeight: "900",
            fontStyle: "italic",
            textTransform: "uppercase",
            letterSpacing: -1,
            fontSize: 30,
            marginBottom: 14,
          }}
        >
          MESSAGES
        </Text>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher une conversation…"
        />
      </View>

      {error && !isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 }}>
          <EmptyState
            icon="⚠️"
            title="Impossible de charger"
            subtitle={error}
            action={{ label: "Réessayer", onPress: refetch }}
          />
        </View>
      ) : (
        <FlatList
          data={isLoading ? [] : filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <ConversationCard
              item={item}
              onPress={() => router.push(`/(tabs)/athlete/messages/${item.id}` as never)}
            />
          )}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 110 }}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refetch}
              tintColor="#FF6B00"
              colors={["#FF6B00"]}
            />
          }
          ListHeaderComponent={
            isLoading ? (
              <View>
                {Array.from({ length: 6 }, (_, i) => <ShimmerRow key={i} />)}
              </View>
            ) : null
          }
          ListEmptyComponent={
            !isLoading ? (
              <EmptyState
                icon="💬"
                title={search ? "Aucun résultat" : "Aucun message"}
                subtitle={
                  search
                    ? "Essayez un autre terme de recherche"
                    : "Votre coach vous enverra un message ici"
                }
              />
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
}
