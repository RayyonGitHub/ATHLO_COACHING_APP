import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetFlatList,
} from "@gorhom/bottom-sheet";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/EmptyState";
import { SearchBar } from "@/components/SearchBar";
import { ShimmerRow } from "@/components/Shimmer";
import { fetchContacts, createConversation } from "@/lib/messages-api";
import { useMessages } from "@/hooks/useMessages";
import type { Contact, Conversation } from "@/lib/types";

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
  return name.split(" ").slice(0, 2).map((w) => w[0] ?? "").join("").toUpperCase();
}

const AVATAR_COLORS = ["#6366F1", "#22C55E", "#F59E0B", "#EC4899", "#14B8A6", "#8B5CF6"];
function avatarColor(name: string): string {
  const code = name.charCodeAt(0) + (name.charCodeAt(1) ?? 0);
  return AVATAR_COLORS[code % AVATAR_COLORS.length] ?? "#6366F1";
}

// ─── Conversation card ────────────────────────────────────────────────────────

function ConversationCard({ item, onPress }: { item: Conversation; onPress: () => void }) {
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
          <Text style={{ color: "#4B5563", fontSize: 11 }}>{formatTime(item.last_message_time)}</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={{ color: hasUnread ? "#9CA3AF" : "#4B5563", fontSize: 12, flex: 1, marginRight: 8 }} numberOfLines={1}>
            {preview}
          </Text>
          {hasUnread && (
            <View style={{ backgroundColor: "#FF6B00", borderRadius: 10, minWidth: 20, height: 20, alignItems: "center", justifyContent: "center", paddingHorizontal: 5 }}>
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

// ─── Contact row (inside creation sheet) ─────────────────────────────────────

function ContactRow({ contact, selected, onToggle }: { contact: Contact; selected: boolean; onToggle: () => void }) {
  const ini = initials(contact.name);
  const accentColor = avatarColor(contact.name);

  return (
    <Pressable
      onPress={onToggle}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderRadius: 14,
        marginBottom: 6,
        backgroundColor: selected ? "rgba(255,107,0,0.08)" : pressed ? "#252525" : "#1E1E1E",
        borderWidth: 1,
        borderColor: selected ? "rgba(255,107,0,0.4)" : "#2D2D2D",
      })}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: `${accentColor}1A`,
          borderWidth: 1,
          borderColor: `${accentColor}40`,
          alignItems: "center",
          justifyContent: "center",
          marginRight: 12,
        }}
      >
        <Text style={{ color: accentColor, fontWeight: "900", fontSize: 13 }}>{ini}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: selected ? "#FFFFFF" : "#D1D5DB", fontWeight: "600", fontSize: 13 }}>
          {contact.name}
        </Text>
        <Text style={{ color: "#6B7280", fontSize: 11, marginTop: 1 }}>{contact.role_label}</Text>
      </View>
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          borderWidth: 2,
          borderColor: selected ? "#FF6B00" : "#3D3D3D",
          backgroundColor: selected ? "#FF6B00" : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {selected && <Ionicons name="checkmark" size={13} color="#fff" />}
      </View>
    </Pressable>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function CoachMessages() {
  const { conversations, isLoading, error, refetch } = useMessages();
  const [search, setSearch] = useState("");

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [groupTitle, setGroupTitle] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["70%", "90%"], []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.display_name.toLowerCase().includes(q) ||
        c.last_message.toLowerCase().includes(q)
    );
  }, [conversations, search]);

  const openCreate = useCallback(async () => {
    setSelectedIds(new Set());
    setGroupTitle("");
    setCreateError(null);
    sheetRef.current?.expand();
    try {
      const data = await fetchContacts();
      setContacts(data);
    } catch {
      setContacts([]);
    }
  }, []);

  const toggleContact = useCallback((id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleCreate = useCallback(async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) { setCreateError("Sélectionnez au moins un contact."); return; }
    const isGroup = ids.length > 1;
    if (isGroup && !groupTitle.trim()) { setCreateError("Donnez un titre au groupe."); return; }
    setIsCreating(true);
    setCreateError(null);
    try {
      const conv = await createConversation({
        participant_ids: ids,
        type: isGroup ? "group" : "direct",
        title: isGroup ? groupTitle.trim() : undefined,
      });
      sheetRef.current?.close();
      refetch();
      router.push(`/(tabs)/coach/messages/${conv.id}` as never);
    } catch (err) {
      setCreateError((err as { message?: string })?.message ?? "Impossible de créer la conversation.");
    } finally {
      setIsCreating(false);
    }
  }, [selectedIds, groupTitle, refetch]);

  const renderBackdrop = useCallback(
    (props: Parameters<typeof BottomSheetBackdrop>[0]) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.7} />
    ),
    []
  );

  const isGroup = selectedIds.size > 1;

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

      <FlatList
        data={isLoading ? [] : filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <ConversationCard
            item={item}
            onPress={() => router.push(`/(tabs)/coach/messages/${item.id}` as never)}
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
            <View>{Array.from({ length: 6 }, (_, i) => <ShimmerRow key={i} />)}</View>
          ) : null
        }
        ListEmptyComponent={
          !isLoading ? (
            error ? (
              <EmptyState
                icon="⚠️"
                title="Impossible de charger"
                subtitle={error}
                action={{ label: "Réessayer", onPress: refetch }}
              />
            ) : (
              <EmptyState
                icon="💬"
                title={search ? "Aucun résultat" : "Aucune conversation"}
                subtitle={
                  search
                    ? "Essayez un autre terme"
                    : "Appuyez sur + pour démarrer une conversation"
                }
              />
            )
          ) : null
        }
      />

      {/* FAB */}
      <Pressable
        onPress={openCreate}
        style={{
          position: "absolute",
          bottom: 24,
          right: 24,
          width: 56,
          height: 56,
          borderRadius: 18,
          backgroundColor: "#FF6B00",
          alignItems: "center",
          justifyContent: "center",
          shadowColor: "#FF6B00",
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.4,
          shadowRadius: 12,
          elevation: 10,
        }}
        hitSlop={8}
      >
        <Ionicons name="create-outline" size={22} color="#fff" />
      </Pressable>

      {/* Creation BottomSheet */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#141414" }}
        handleIndicatorStyle={{ backgroundColor: "#3D3D3D", width: 36 }}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
      >
        <View style={{ paddingHorizontal: 24, paddingBottom: 12 }}>
          <Text
            style={{
              color: "#FFFFFF",
              fontWeight: "900",
              fontStyle: "italic",
              textTransform: "uppercase",
              fontSize: 18,
              letterSpacing: -0.5,
              marginBottom: 4,
            }}
          >
            NOUVELLE CONVERSATION
          </Text>
          <Text style={{ color: "#6B7280", fontSize: 12, marginBottom: 14 }}>
            {selectedIds.size === 0
              ? "Sélectionnez un ou plusieurs clients"
              : `${selectedIds.size} sélectionné${selectedIds.size > 1 ? "s" : ""}`}
          </Text>

          {createError && (
            <View
              style={{
                backgroundColor: "rgba(239,68,68,0.1)",
                borderWidth: 1,
                borderColor: "rgba(239,68,68,0.3)",
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 10,
                marginBottom: 12,
              }}
            >
              <Text style={{ color: "#F87171", fontSize: 13 }}>{createError}</Text>
            </View>
          )}

          {isGroup && (
            <TextInput
              value={groupTitle}
              onChangeText={setGroupTitle}
              placeholder="Nom du groupe"
              placeholderTextColor="#4B5563"
              style={{
                backgroundColor: "#1E1E1E",
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                color: "#fff",
                fontSize: 14,
                borderWidth: 1,
                borderColor: "#2D2D2D",
                marginBottom: 12,
              }}
            />
          )}
        </View>

        <BottomSheetFlatList
          data={contacts}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <ContactRow
              contact={item}
              selected={selectedIds.has(item.id)}
              onToggle={() => toggleContact(item.id)}
            />
          )}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 120 }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingVertical: 32 }}>
              <Text style={{ color: "#6B7280", fontSize: 13 }}>Chargement des contacts…</Text>
            </View>
          }
          ListFooterComponent={
            selectedIds.size > 0 ? (
              <Pressable
                onPress={handleCreate}
                disabled={isCreating}
                style={{
                  backgroundColor: "#FF6B00",
                  borderRadius: 16,
                  paddingVertical: 16,
                  alignItems: "center",
                  marginTop: 8,
                  opacity: isCreating ? 0.6 : 1,
                }}
              >
                {isCreating ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text
                    style={{
                      color: "#fff",
                      fontWeight: "900",
                      fontStyle: "italic",
                      textTransform: "uppercase",
                      letterSpacing: -0.5,
                      fontSize: 13,
                    }}
                  >
                    {isGroup ? "CRÉER LE GROUPE" : "DÉMARRER LA CONVERSATION"}
                  </Text>
                )}
              </Pressable>
            ) : null
          }
        />
      </BottomSheet>
    </SafeAreaView>
  );
}
