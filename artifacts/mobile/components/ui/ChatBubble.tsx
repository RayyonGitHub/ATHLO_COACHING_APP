import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface Props {
  message: string;
  timestamp: string;
  isMine: boolean;
  senderName?: string;
}

export function ChatBubble({ message, timestamp, isMine, senderName }: Props) {
  const colors = useColors();

  return (
    <View style={[styles.wrapper, isMine ? styles.wrapperMine : styles.wrapperTheirs]}>
      <View
        style={[
          styles.bubble,
          {
            backgroundColor: isMine ? colors.primary : colors.card,
            borderBottomRightRadius: isMine ? 4 : 20,
            borderBottomLeftRadius: isMine ? 20 : 4,
            borderWidth: isMine ? 0 : 1,
            borderColor: colors.border,
          },
        ]}
      >
        {senderName && !isMine && (
          <Text style={[styles.sender, { color: colors.primary }]}>{senderName}</Text>
        )}
        <Text style={[styles.text, { color: isMine ? "#FFFFFF" : colors.foreground }]}>
          {message}
        </Text>
      </View>
      <Text style={[styles.time, { color: colors.mutedForeground }]}>{timestamp}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginVertical: 4, maxWidth: "78%" },
  wrapperMine: { alignSelf: "flex-end", alignItems: "flex-end" },
  wrapperTheirs: { alignSelf: "flex-start", alignItems: "flex-start" },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  sender: { fontSize: 11, fontWeight: "600", fontFamily: "Inter_600SemiBold", marginBottom: 3 },
  text: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  time: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: 4, marginHorizontal: 4 },
});
