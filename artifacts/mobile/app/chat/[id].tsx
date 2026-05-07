import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { ChatBubble } from "@/components/ui/ChatBubble";
import { useColors } from "@/hooks/useColors";

const CONV_NAMES: Record<string, string> = {
  "1": "Alex Rivera",
  "2": "Sarah Mitchell",
  "3": "Jordan Kim",
  "4": "Team ATHLO",
  "5": "Maya Patel",
  "6": "Tom Beckett",
};

const INITIAL_MESSAGES = [
  { id: "1", text: "Hey coach! Just finished the morning workout 💪", isMine: false, time: "8:02 AM" },
  { id: "2", text: "Great work! How were the squats feeling today?", isMine: true, time: "8:15 AM" },
  { id: "3", text: "Really solid. Hit 4×6 at 120kg, no struggle at all", isMine: false, time: "8:17 AM" },
  { id: "4", text: "That's a 5kg PR! Let's bump it up next session", isMine: true, time: "8:20 AM" },
  { id: "5", text: "Awesome. What about nutrition today?", isMine: false, time: "8:21 AM" },
  { id: "6", text: "Keep protein at 190g, carbs around 250g post-workout. You've got the plan dialed in", isMine: true, time: "8:25 AM" },
  { id: "7", text: "Thanks! I'll make sure to hit those macros today 💪", isMine: false, time: "8:26 AM" },
];

export default function ChatConversation() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const name = CONV_NAMES[id ?? "1"] ?? "Chat";
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState("");

  function send() {
    if (!input.trim()) return;
    const newMsg = {
      id: Date.now().toString(),
      text: input.trim(),
      isMine: true,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages((prev) => [...prev, newMsg]);
    setInput("");
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0),
            borderBottomColor: colors.border,
            backgroundColor: colors.background,
          },
        ]}
      >
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <View style={styles.headerInfo}>
          <Text style={[styles.headerName, { color: colors.foreground }]}>{name}</Text>
          <Text style={[styles.headerStatus, { color: "#22C55E" }]}>Online</Text>
        </View>
        <Pressable>
          <Feather name="more-vertical" size={22} color={colors.foreground} />
        </Pressable>
      </View>

      <FlatList
        data={messages}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => (
          <ChatBubble
            message={item.text}
            timestamp={item.time}
            isMine={item.isMine}
          />
        )}
        contentContainerStyle={[styles.list, { paddingBottom: 12 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />

      <View
        style={[
          styles.inputBar,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom + 8,
          },
        ]}
      >
        <Pressable style={[styles.iconBtn, { backgroundColor: colors.card }]}>
          <Feather name="paperclip" size={18} color={colors.mutedForeground} />
        </Pressable>
        <View style={[styles.inputWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            placeholder="Message..."
            placeholderTextColor={colors.mutedForeground}
            value={input}
            onChangeText={setInput}
            multiline
            returnKeyType="send"
            onSubmitEditing={send}
          />
          <Pressable onPress={() => {}}>
            <Feather name="mic" size={18} color={colors.mutedForeground} />
          </Pressable>
        </View>
        <Pressable
          onPress={send}
          style={[
            styles.sendBtn,
            { backgroundColor: input.trim() ? colors.primary : colors.muted },
          ]}
        >
          <Feather name="send" size={18} color={input.trim() ? "#FFF" : colors.mutedForeground} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  back: { padding: 4 },
  headerInfo: { flex: 1 },
  headerName: { fontSize: 16, fontWeight: "700", fontFamily: "Inter_700Bold" },
  headerStatus: { fontSize: 12, fontFamily: "Inter_400Regular" },
  list: { paddingHorizontal: 16, paddingTop: 16 },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  inputWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: 1,
    gap: 10,
    maxHeight: 120,
  },
  input: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", maxHeight: 100 },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
});
