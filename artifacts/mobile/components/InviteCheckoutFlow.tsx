import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Web fallback — opens the web app link instead.

interface Props {
  inviteToken: string;
}

export default function InviteCheckoutFlow({ inviteToken: _ }: Props) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 }}>
        <View
          style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: "rgba(255,107,0,0.1)",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 24,
          }}
        >
          <Ionicons name="phone-portrait-outline" size={38} color="#FF6B00" />
        </View>
        <Text
          style={{
            color: "#fff",
            fontWeight: "900",
            fontStyle: "italic",
            textTransform: "uppercase",
            fontSize: 22,
            textAlign: "center",
            letterSpacing: -0.5,
            marginBottom: 12,
          }}
        >
          Application mobile requise
        </Text>
        <Text
          style={{
            color: "#9CA3AF",
            fontSize: 14,
            textAlign: "center",
            lineHeight: 22,
            marginBottom: 32,
          }}
        >
          Veuillez ouvrir le lien depuis l'application mobile ATHLO pour finaliser votre inscription.
        </Text>
        <Pressable onPress={() => router.replace("/(auth)/login")} hitSlop={8}>
          <Text style={{ color: "#6B7280", fontSize: 13 }}>← Retour à la connexion</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
