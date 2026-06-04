import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { Ionicons } from "@expo/vector-icons";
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
  DeviceEventEmitter,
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
  fetchConversations,
  fetchMessages,
  markAsRead,
  sendMessage,
} from "@/lib/messages-api";
import type { Conversation, Message } from "@/lib/types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatMsgTime(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

const EMOJIS = ["😀", "😂", "😊", "😍", "🔥", "💪", "👏", "🎯", "✅", "🚀", "❤️", "🙌"];

function initials(name: string): string {
  return name.split(" ").slice(0, 2).map((w) => w[0] ?? "").join("").toUpperCase();
}

// ─── Message bubble ───────────────────────────────────────────────────────────

function MessageBubble({ msg }: { msg: Message }) {
  const isOwn = msg.is_own_message;

  return (
    <View
      style={{
        marginBottom: 6,
        maxWidth: "80%",
        alignSelf: isOwn ? "flex-end" : "flex-start",
        alignItems: isOwn ? "flex-end" : "flex-start",
      }}
    >
      <View
        style={{
          backgroundColor: isOwn ? "#FF6B00" : "#1E1E1E",
          borderRadius: 18,
          borderBottomRightRadius: isOwn ? 4 : 18,
          borderBottomLeftRadius: isOwn ? 18 : 4,
          borderWidth: isOwn ? 0 : 1,
          borderColor: "#2A2A2A",
          paddingHorizontal: 14,
          paddingVertical: 10,
        }}
      >
        <Text style={{ color: "#FFFFFF", fontSize: 14, lineHeight: 20 }}>{msg.content}</Text>
      </View>
      <Text style={{ color: "#4B5563", fontSize: 10, marginTop: 3, marginHorizontal: 4 }}>
        {formatMsgTime(msg.created_at)}
      </Text>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function AthleteConversationScreen() {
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
  const emojiSnapPoints = useMemo(() => ["28%"], []);

  const loadMessages = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setError(null);
    try {
      const data = await fetchMessages(convId);
      setMessages(data.slice().reverse());
      void markAsRead(convId)
        .then(() => DeviceEventEmitter.emit("messages:read"))
        .catch(() => {});
    } catch (err) {
      if (!silent) setError((err as { message?: string })?.message ?? "Erreur de chargement");
    } finally {
      setIsLoading(false);
    }
  }, [convId]);

  useEffect(() => {
    fetchConversations()
      .then((convs) => setConversation(convs.find((c) => c.id === convId) ?? null))
      .catch(() => {});

    loadMessages();
    const interval = setInterval(() => loadMessages(true), 5000);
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
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.5} />
    ),
    []
  );

  const displayName = conversation?.display_name ?? "";
  const ini = displayName ? initials(displayName) : "…";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#121212" }} edges={["top"]}>
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: 12,
          backgroundColor: "#0F0F0F",
          borderBottomWidth: 1,
          borderBottomColor: "#1C1C1C",
        }}
      >
        <Pressable onPress={() => router.back()} hitSlop={12} style={{ marginRight: 12 }}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              backgroundColor: "#1C1C1C",
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 1,
              borderColor: "#2A2A2A",
            }}
          >
            <Ionicons name="arrow-back" size={18} color="#9CA3AF" />
          </View>
        </Pressable>

        {/* Avatar */}
        <View
          style={{
            width: 38,
            height: 38,
            borderRadius: 19,
            backgroundColor: "rgba(255,107,0,0.12)",
            borderWidth: 1.5,
            borderColor: "rgba(255,107,0,0.3)",
            alignItems: "center",
            justifyContent: "center",
            marginRight: 10,
          }}
        >
          <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 13 }}>{ini}</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 15 }} numberOfLines={1}>
            {displayName || "…"}
          </Text>
          {conversation?.subtitle ? (
            <Text style={{ color: "#6B7280", fontSize: 11, marginTop: 1 }}>
              {conversation.subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Messages + input */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
        keyboardVerticalOffset={0}
      >
        {isLoading ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator color="#FF6B00" size="large" />
          </View>
        ) : error ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 }}>
            <Text style={{ color: "#fff", fontWeight: "600", marginBottom: 12 }}>
              Impossible de charger
            </Text>
            <Pressable
              onPress={() => loadMessages()}
              style={{ backgroundColor: "#FF6B00", borderRadius: 14, paddingHorizontal: 24, paddingVertical: 10 }}
            >
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 13 }}>Réessayer</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            inverted
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => <MessageBubble msg={item} />}
            contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 16 }}
            ListEmptyComponent={
              <View style={{ alignItems: "center", paddingVertical: 48 }}>
                <Text style={{ color: "#4B5563", fontSize: 13 }}>Démarrez la conversation</Text>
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
            paddingVertical: 10,
            backgroundColor: "#0F0F0F",
            borderTopWidth: 1,
            borderTopColor: "#1C1C1C",
            gap: 8,
          }}
        >
          <Pressable
            onPress={() => emojiSheetRef.current?.expand()}
            hitSlop={8}
            style={{ width: 38, height: 38, alignItems: "center", justifyContent: "center" }}
          >
            <Text style={{ fontSize: 22 }}>😊</Text>
          </Pressable>

          <View
            style={{
              flex: 1,
              backgroundColor: "#1A1A1A",
              borderRadius: 22,
              borderWidth: 1,
              borderColor: "#2A2A2A",
              paddingHorizontal: 16,
              paddingVertical: 9,
              minHeight: 44,
              maxHeight: 120,
              justifyContent: "center",
            }}
          >
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder="Message…"
              placeholderTextColor="#4B5563"
              multiline
              style={{ color: "#FFFFFF", fontSize: 14, lineHeight: 20 }}
            />
          </View>

          <Pressable
            onPress={handleSend}
            disabled={!inputText.trim() || isSending}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: inputText.trim() ? "#FF6B00" : "#252525",
              alignItems: "center",
              justifyContent: "center",
              shadowColor: inputText.trim() ? "#FF6B00" : "transparent",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.4,
              shadowRadius: 8,
              elevation: inputText.trim() ? 6 : 0,
            }}
          >
            {isSending ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Ionicons name="send" size={17} color={inputText.trim() ? "#fff" : "#4B5563"} />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* Emoji picker */}
      <BottomSheet
        ref={emojiSheetRef}
        index={-1}
        snapPoints={emojiSnapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#141414" }}
        handleIndicatorStyle={{ backgroundColor: "#3D3D3D", width: 36 }}
      >
        <BottomSheetScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingVertical: 16 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, justifyContent: "center" }}>
            {EMOJIS.map((emoji) => (
              <Pressable
                key={emoji}
                onPress={() => handleEmoji(emoji)}
                style={({ pressed }) => ({
                  width: 52,
                  height: 52,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: pressed ? "#2D2D2D" : "#1E1E1E",
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: "#2A2A2A",
                })}
              >
                <Text style={{ fontSize: 26 }}>{emoji}</Text>
              </Pressable>
            ))}
          </View>
        </BottomSheetScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}
