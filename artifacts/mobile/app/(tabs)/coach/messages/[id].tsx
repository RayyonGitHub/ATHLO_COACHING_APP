import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { router, useLocalSearchParams } from "expo-router";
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
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  fetchMessages,
  markAsRead,
  sendMessage,
} from "@/lib/messages-api";
import type { Conversation, Message } from "@/lib/types";
import { fetchConversations } from "@/lib/messages-api";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatMsgTime(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

const EMOJIS = ["😀", "😂", "😊", "😍", "🔥", "💪", "👏", "🎯", "✅", "🚀", "❤️", "🙌"];

// ---------------------------------------------------------------------------
// Message bubble
// ---------------------------------------------------------------------------

function MessageBubble({
  msg,
  showSender,
}: {
  msg: Message;
  showSender: boolean;
}) {
  const isOwn = msg.is_own_message;

  return (
    <View
      className={`mb-2 max-w-[80%] ${isOwn ? "self-end items-end" : "self-start items-start"}`}
    >
      {showSender && !isOwn && (
        <Text className="text-gray-500 text-xs mb-1 ml-1">{msg.sender_name}</Text>
      )}
      <View
        style={{
          backgroundColor: isOwn ? "#FF6B00" : "#1E1E1E",
          borderRadius: 16,
          borderBottomRightRadius: isOwn ? 4 : 16,
          borderBottomLeftRadius: isOwn ? 16 : 4,
          borderWidth: isOwn ? 0 : 1,
          borderColor: "#2D2D2D",
          paddingHorizontal: 14,
          paddingVertical: 10,
        }}
      >
        <Text className="text-white text-sm leading-5">{msg.content}</Text>
      </View>
      <Text className="text-gray-500 text-xs mt-1 mx-1">
        {formatMsgTime(msg.created_at)}
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function CoachConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const convId = Number(id);

  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);

  const listRef = useRef<FlatList<Message>>(null);
  const emojiSheetRef = useRef<BottomSheet>(null);
  const membersSheetRef = useRef<BottomSheet>(null);
  const emojiSnapPoints = useMemo(() => ["25%"], []);
  const membersSnapPoints = useMemo(() => ["50%"], []);

  const loadMessages = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setError(null);
    try {
      const data = await fetchMessages(convId);
      setMessages(data.slice().reverse());
    } catch (err) {
      if (!silent) {
        setError((err as { message?: string })?.message ?? "Erreur de chargement");
      }
    } finally {
      setIsLoading(false);
    }
  }, [convId]);

  useEffect(() => {
    // Load conversation info
    fetchConversations()
      .then((convs) => {
        const found = convs.find((c) => c.id === convId) ?? null;
        setConversation(found);
      })
      .catch(() => {});

    loadMessages();
    markAsRead(convId).catch(() => {});

    const interval = setInterval(() => {
      loadMessages(true);
    }, 5000);

    return () => clearInterval(interval);
  }, [convId, loadMessages]);

  const handleSend = useCallback(async () => {
    const text = inputText.trim();
    if (!text || isSending) return;
    setInputText("");
    setIsSending(true);
    try {
      const msg = await sendMessage(convId, text);
      setMessages((prev) => [{ ...msg }, ...prev]);
    } catch {
      setInputText(text);
    } finally {
      setIsSending(false);
    }
  }, [inputText, convId, isSending]);

  const handleEmoji = useCallback((emoji: string) => {
    setInputText((prev) => prev + emoji);
    emojiSheetRef.current?.close();
  }, []);

  const renderBackdrop = useCallback(
    (props: Parameters<typeof BottomSheetBackdrop>[0]) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.5}
      />
    ),
    []
  );

  const members = conversation?.members ?? [];

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center px-4 pt-4 pb-3 border-b border-[#2D2D2D]">
        <Pressable onPress={() => router.back()} hitSlop={12} className="mr-3">
          <Text className="text-primary text-xl">←</Text>
        </Pressable>
        <View className="flex-1">
          <Text className="text-white font-bold text-base" numberOfLines={1}>
            {conversation?.display_name ?? "…"}
          </Text>
          {conversation?.subtitle ? (
            <Text className="text-gray-500 text-xs">{conversation.subtitle}</Text>
          ) : null}
        </View>
        <Pressable
          onPress={() => membersSheetRef.current?.expand()}
          hitSlop={12}
          className="ml-2 bg-[#2D2D2D] rounded-lg px-3 py-1.5"
        >
          <Text className="text-gray-400 text-xs">Membres</Text>
        </Pressable>
      </View>

      {/* Messages */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
        keyboardVerticalOffset={0}
      >
        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color="#FF6B00" size="large" />
          </View>
        ) : error ? (
          <View className="flex-1 items-center justify-center px-6">
            <Text className="text-white font-semibold mb-2">Impossible de charger</Text>
            <Pressable onPress={() => loadMessages()} className="bg-primary rounded-xl px-6 py-2 mt-2">
              <Text className="text-white font-black text-xs uppercase">Réessayer</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            inverted
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item, index }) => {
              const nextMsg = messages[index - 1];
              const showSender = !item.is_own_message && (conversation?.is_group ?? false) &&
                (!nextMsg || nextMsg.sender !== item.sender);
              return <MessageBubble msg={item} showSender={showSender} />;
            }}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingVertical: 12,
            }}
            ListEmptyComponent={
              <View className="items-center py-12">
                <Text className="text-gray-500 text-sm">Démarrez la conversation</Text>
              </View>
            }
          />
        )}

        {/* Input bar */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            paddingHorizontal: 12,
            paddingVertical: 8,
            paddingBottom: Platform.OS === "ios" ? 8 : 8,
            backgroundColor: "#1E1E1E",
            borderTopWidth: 1,
            borderTopColor: "#2D2D2D",
            gap: 8,
          }}
        >
          <Pressable
            onPress={() => emojiSheetRef.current?.expand()}
            className="w-9 h-9 items-center justify-center rounded-xl bg-[#2D2D2D]"
          >
            <Text style={{ fontSize: 18 }}>😊</Text>
          </Pressable>
          <TextInput
            value={inputText}
            onChangeText={setInputText}
            placeholder="Écrivez un message..."
            placeholderTextColor="#6B7280"
            multiline
            style={{
              flex: 1,
              backgroundColor: "#2D2D2D",
              borderRadius: 20,
              paddingHorizontal: 14,
              paddingVertical: 8,
              color: "#fff",
              fontSize: 14,
              maxHeight: 120,
              borderWidth: 1,
              borderColor: "#3D3D3D",
            }}
          />
          <Pressable
            onPress={handleSend}
            disabled={!inputText.trim() || isSending}
            className={`w-9 h-9 items-center justify-center rounded-full ${
              inputText.trim() ? "bg-primary" : "bg-[#2D2D2D]"
            }`}
          >
            {isSending ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text className="text-white font-bold text-base">→</Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* Emoji picker sheet */}
      <BottomSheet
        ref={emojiSheetRef}
        index={-1}
        snapPoints={emojiSnapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#1E1E1E" }}
        handleIndicatorStyle={{ backgroundColor: "#6B7280" }}
      >
        <View className="px-6 pt-2 pb-6">
          <View className="flex-row flex-wrap gap-3 justify-center">
            {EMOJIS.map((emoji) => (
              <Pressable
                key={emoji}
                onPress={() => handleEmoji(emoji)}
                className="w-12 h-12 items-center justify-center bg-[#2D2D2D] rounded-xl"
              >
                <Text style={{ fontSize: 24 }}>{emoji}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </BottomSheet>

      {/* Members sheet */}
      <BottomSheet
        ref={membersSheetRef}
        index={-1}
        snapPoints={membersSnapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#1E1E1E" }}
        handleIndicatorStyle={{ backgroundColor: "#6B7280" }}
      >
        <BottomSheetScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}>
          <Text className="text-white font-black italic uppercase tracking-tighter text-lg mb-4">
            MEMBRES ({members.length})
          </Text>
          {members.map((m) => (
            <View
              key={m.id}
              className="flex-row items-center bg-[#2D2D2D] rounded-xl px-4 py-3 mb-2"
            >
              <View className="w-9 h-9 rounded-full bg-[#3D3D3D] items-center justify-center mr-3">
                <Text className="text-white font-black text-xs">
                  {m.name
                    .split(" ")
                    .slice(0, 2)
                    .map((w) => w[0] ?? "")
                    .join("")
                    .toUpperCase()}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="text-white font-semibold text-sm">{m.name}</Text>
                <Text className="text-gray-500 text-xs">{m.role_label}</Text>
              </View>
              {m.is_current_user && (
                <View className="bg-primary/20 rounded-lg px-2 py-0.5">
                  <Text className="text-primary text-xs font-bold">Moi</Text>
                </View>
              )}
            </View>
          ))}
        </BottomSheetScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}
