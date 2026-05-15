import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetFlatList,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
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
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { fetchContacts, createConversation } from "@/lib/messages-api";
import { useMessages } from "@/hooks/useMessages";
import type { Contact, Conversation } from "@/lib/types";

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
// Contact row (inside creation sheet)
// ---------------------------------------------------------------------------

function ContactRow({
  contact,
  selected,
  onToggle,
}: {
  contact: Contact;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable
      onPress={onToggle}
      className={`flex-row items-center px-4 py-3 rounded-xl border mb-2 ${
        selected ? "bg-primary/10 border-primary/50" : "bg-[#2D2D2D] border-[#3D3D3D]"
      }`}
    >
      <View className="w-9 h-9 rounded-full bg-[#3D3D3D] items-center justify-center mr-3">
        <Text className="text-white text-xs font-black">
          {initials(contact.name)}
        </Text>
      </View>
      <View className="flex-1">
        <Text className={`text-sm font-semibold ${selected ? "text-white" : "text-gray-300"}`}>
          {contact.name}
        </Text>
        <Text className="text-gray-500 text-xs">{contact.role_label}</Text>
      </View>
      <View
        className={`w-5 h-5 rounded-full border-2 items-center justify-center ${
          selected ? "border-primary bg-primary" : "border-[#4D4D4D]"
        }`}
      >
        {selected && <Text className="text-white text-xs">✓</Text>}
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function CoachMessages() {
  const { conversations, isLoading, error, refetch } = useMessages();
  const [search, setSearch] = useState("");

  // Creation sheet state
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
    if (ids.length === 0) {
      setCreateError("Sélectionnez au moins un contact.");
      return;
    }
    const isGroup = ids.length > 1;
    if (isGroup && !groupTitle.trim()) {
      setCreateError("Donnez un titre au groupe.");
      return;
    }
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
      setCreateError(
        (err as { message?: string })?.message ?? "Impossible de créer la conversation."
      );
    } finally {
      setIsCreating(false);
    }
  }, [selectedIds, groupTitle, refetch]);

  const renderBackdrop = useCallback(
    (props: Parameters<typeof BottomSheetBackdrop>[0]) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.6}
      />
    ),
    []
  );

  const isGroup = selectedIds.size > 1;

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
                router.push(`/(tabs)/coach/messages/${item.id}` as never)
              }
            />
          )}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
          ListEmptyComponent={
            <View className="items-center py-16">
              <Text className="text-5xl mb-4">💬</Text>
              <Text className="text-white font-semibold mb-1">
                {search ? "Aucun résultat" : "Aucune conversation"}
              </Text>
              <Text className="text-gray-500 text-sm text-center">
                {search
                  ? "Essayez un autre terme"
                  : "Appuyez sur + pour démarrer une conversation"}
              </Text>
            </View>
          }
        />
      )}

      {/* FAB */}
      <Pressable
        onPress={openCreate}
        style={{ position: "absolute", bottom: 24, right: 24 }}
        className="w-14 h-14 rounded-full bg-primary items-center justify-center shadow-lg"
      >
        <Text className="text-white text-3xl font-light" style={{ lineHeight: 36 }}>
          +
        </Text>
      </Pressable>

      {/* Création conversation BottomSheet */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#1E1E1E" }}
        handleIndicatorStyle={{ backgroundColor: "#6B7280" }}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
      >
        <View className="px-6 pb-3">
          <Text className="text-white font-black italic uppercase tracking-tighter text-lg mb-1">
            NOUVELLE CONVERSATION
          </Text>
          <Text className="text-gray-500 text-xs mb-3">
            {selectedIds.size === 0
              ? "Sélectionnez un ou plusieurs clients"
              : `${selectedIds.size} sélectionné${selectedIds.size > 1 ? "s" : ""}`}
          </Text>

          {createError && (
            <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-2 mb-3">
              <Text className="text-red-400 text-sm">{createError}</Text>
            </View>
          )}

          {isGroup && (
            <TextInput
              value={groupTitle}
              onChangeText={setGroupTitle}
              placeholder="Nom du groupe"
              placeholderTextColor="#6B7280"
              style={{
                backgroundColor: "#2D2D2D",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                color: "#fff",
                fontSize: 14,
                borderWidth: 1,
                borderColor: "#3D3D3D",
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
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
          ListEmptyComponent={
            <View className="items-center py-8">
              <Text className="text-gray-500 text-sm">Chargement des contacts...</Text>
            </View>
          }
          ListFooterComponent={
            selectedIds.size > 0 ? (
              <Pressable
                onPress={handleCreate}
                disabled={isCreating}
                className={`bg-primary rounded-xl py-4 items-center mt-2 ${isCreating ? "opacity-60" : ""}`}
              >
                {isCreating ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white font-black italic uppercase tracking-tighter text-sm">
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
