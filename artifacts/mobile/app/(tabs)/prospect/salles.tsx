import React from "react";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ProspectScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 px-6 py-4">
        <Text className="text-white font-black italic uppercase tracking-tighter text-2xl">
          SALLES
        </Text>
        <Text className="text-gray-400 mt-1">À venir</Text>
      </View>
    </SafeAreaView>
  );
}
