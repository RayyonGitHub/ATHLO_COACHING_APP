import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function CheckoutScreen() {
  const { coachId } = useLocalSearchParams<{ coachId: string }>();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center px-6 pt-6 pb-4">
        <Pressable onPress={() => router.back()} className="mr-4" hitSlop={12}>
          <Text className="text-primary text-xl">←</Text>
        </Pressable>
        <Text className="text-white font-black italic uppercase tracking-tighter text-2xl">
          CONTACTER
        </Text>
      </View>

      <View className="flex-1 items-center justify-center px-6">
        <Text className="text-5xl mb-4">🚀</Text>
        <Text className="text-white font-black italic uppercase tracking-tighter text-xl mb-2 text-center">
          Bientôt disponible
        </Text>
        <Text className="text-gray-400 text-sm text-center leading-5">
          Le formulaire de contact et de devis sera disponible prochainement.
        </Text>
      </View>
    </SafeAreaView>
  );
}
