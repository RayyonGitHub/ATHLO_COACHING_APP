import { Feather } from "@expo/vector-icons";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { router } from "expo-router";

const CONVERSATIONS = [
  {
    id: "1",
    name: "Alex Rivera",
    lastMessage: "Thanks! I'll make sure to hit those macros today 💪",
    time: "2m ago",
    unread: 2,
    isOnline: true,
  },
  {
    id: "2",
    name: "Sarah Mitchell",
    lastMessage: "How was the long run? Did you hit the targets?",
    time: "1h ago",
    unread: 0,
    isOnline: true,
  },
  {
    id: "3",
    name: "Jordan Kim",
    lastMessage: "Session confirmed for Thursday at 6 PM",
    time: "3h ago",
    unread: 0,
    isOnline: false,
  },
  {
    id: "4",
    name: "Team ATHLO",
    lastMessage: "New challenge starts Monday — are you in?",
    time: "Yesterday",
    unread: 5,
    isOnline: false,
    isGroup: true,
  },
  {
    id: "5",
    name: "Maya Patel",
    lastMessage: "Sent you a new nutrition plan 📋",
    time: "Yesterday",
    unread: 1,
    isOnline: false,
  },
  {
    id: "6",
    name: "Tom Beckett",
    lastMessage: "I completed the first week! Feeling great",
    time: "2d ago",
    unread: 0,
    isOnline: false,
  },
];

const AVATAR_COLORS = ["#FF6A00", "#8B5CF6", "#22C55E", "#3B82F6", "#F59E0B", "#EF4444"];

export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Messages</Text>
        <Pressable style={[styles.addBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="edit-2" size={18} color={colors.foreground} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {CONVERSATIONS.map((conv, i) => {
          const avatarColor = AVATAR_COLORS[i % AVATAR_COLORS.length];
          const initials = conv.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

          return (
            <Pressable
              key={conv.id}
              onPress={() => router.push(`/chat/${conv.id}` as any)}
              style={({ pressed }) => [
                styles.convRow,
                {
                  backgroundColor: pressed ? colors.card : "transparent",
                  borderBottomColor: colors.border,
                },
              ]}
            >
              <View style={styles.avatarWrap}>
                <View style={[styles.avatar, { backgroundColor: `${avatarColor}20` }]}>
                  {conv.isGroup ? (
                    <Feather name="users" size={18} color={avatarColor} />
                  ) : (
                    <Text style={[styles.initials, { color: avatarColor }]}>{initials}</Text>
                  )}
                </View>
                {conv.isOnline && (
                  <View style={[styles.onlineDot, { backgroundColor: "#22C55E", borderColor: colors.background }]} />
                )}
              </View>
              <View style={styles.convBody}>
                <View style={styles.topRow}>
                  <Text style={[styles.convName, { color: colors.foreground }]}>{conv.name}</Text>
                  <Text style={[styles.convTime, { color: conv.unread > 0 ? colors.primary : colors.mutedForeground }]}>
                    {conv.time}
                  </Text>
                </View>
                <View style={styles.bottomRow}>
                  <Text
                    style={[
                      styles.lastMsg,
                      {
                        color: conv.unread > 0 ? colors.foreground : colors.mutedForeground,
                        fontWeight: conv.unread > 0 ? "500" : "400",
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {conv.lastMessage}
                  </Text>
                  {conv.unread > 0 && (
                    <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                      <Text style={styles.badgeText}>{conv.unread}</Text>
                    </View>
                  )}
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <Pressable
        style={[styles.fab, { backgroundColor: colors.primary, bottom: insets.bottom + 100 }]}
      >
        <Feather name="plus" size={24} color="#FFF" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerTitle: { fontSize: 28, fontWeight: "700", fontFamily: "Inter_700Bold" },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  scroll: { paddingHorizontal: 20 },
  convRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 8,
    gap: 14,
    marginBottom: 2,
  },
  avatarWrap: { position: "relative" },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: { fontSize: 18, fontWeight: "700", fontFamily: "Inter_700Bold" },
  onlineDot: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
  convBody: { flex: 1 },
  topRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  convName: { fontSize: 15, fontWeight: "600", fontFamily: "Inter_600SemiBold" },
  convTime: { fontSize: 12, fontFamily: "Inter_400Regular" },
  bottomRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  lastMsg: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular" },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  badgeText: { color: "#FFF", fontSize: 11, fontWeight: "700", fontFamily: "Inter_700Bold" },
  fab: {
    position: "absolute",
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#FF6A00",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
});
