import { router } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useNutrition } from "@/hooks/useNutrition";
import type { NutritionPlan } from "@/lib/types";

function PlanCard({ plan }: { plan: NutritionPlan }) {
  return (
    <Pressable
      onPress={() => router.push(`/(tabs)/athlete/nutrition/${plan.id}` as never)}
      className="bg-card border border-border rounded-2xl px-4 py-4 mb-3 flex-row items-center"
    >
      <View className="w-12 h-12 rounded-xl bg-primary/10 items-center justify-center mr-4">
        <Text style={{ fontSize: 24 }}>🥗</Text>
      </View>
      <View className="flex-1">
        <Text className="text-white font-bold text-base" numberOfLines={1}>
          {plan.titre}
        </Text>
        {plan.description ? (
          <Text className="text-gray-500 text-xs mt-0.5" numberOfLines={1}>
            {plan.description}
          </Text>
        ) : null}
        <View className="flex-row items-center mt-1.5 gap-3">
          <View className="flex-row items-center gap-1">
            <Text style={{ fontSize: 11 }}>📋</Text>
            <Text className="text-gray-400 text-xs">
              {plan.recettes.length} recette{plan.recettes.length !== 1 ? "s" : ""}
            </Text>
          </View>
        </View>
      </View>
      <Text className="text-primary font-black text-base ml-2">→</Text>
    </Pressable>
  );
}

export default function AthleteNutrition() {
  const { plans, isLoading, error, refetch } = useNutrition();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="px-6 pt-6 pb-3">
        <Text className="text-white font-black italic uppercase tracking-tighter text-3xl">
          NUTRITION
        </Text>
        <Text className="text-gray-500 text-sm mt-1">Vos plans nutritionnels</Text>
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
          data={plans}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <PlanCard plan={item} />}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
          ListEmptyComponent={
            <View className="items-center py-16">
              <Text className="text-5xl mb-4">🥗</Text>
              <Text className="text-white font-semibold mb-1">Aucun plan nutritionnel</Text>
              <Text className="text-gray-500 text-sm text-center">
                Votre coach vous assignera des plans nutritionnels ici
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
