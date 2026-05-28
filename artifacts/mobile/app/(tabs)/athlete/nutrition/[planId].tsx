import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { fetchPlan, fetchRecipes } from "@/lib/nutrition-api";
import type { NutritionPlan, Recipe } from "@/lib/types";

const TYPE_COLORS: Record<string, string> = {
  "Petit-déjeuner": "#F59E0B",
  "Déjeuner": "#10B981",
  "Dîner": "#6366F1",
  "Collation": "#EC4899",
  "Pre-workout": "#FF6B00",
};

function MacroChip({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View className="items-center px-3 py-1.5 bg-card-alt rounded-xl border border-border">
      <Text className="text-xs font-bold" style={{ color }}>{value}g</Text>
      <Text className="text-gray-500 text-xs">{label}</Text>
    </View>
  );
}

function RecipeRow({ recipe }: { recipe: Recipe }) {
  const badgeColor = TYPE_COLORS[recipe.type] ?? "#6B7280";
  return (
    <View className="bg-card border border-border rounded-2xl px-4 py-3 mb-2">
      <View className="flex-row items-start justify-between mb-2">
        <View className="flex-1 mr-3">
          <Text className="text-white font-semibold text-sm" numberOfLines={1}>
            {recipe.nom}
          </Text>
          <View
            className="self-start mt-1 px-2 py-0.5 rounded-full"
            style={{ backgroundColor: badgeColor + "22" }}
          >
            <Text className="text-xs font-semibold" style={{ color: badgeColor }}>
              {recipe.type}
            </Text>
          </View>
        </View>
        <View className="items-end">
          <Text className="text-primary font-black text-base">{recipe.calories}</Text>
          <Text className="text-gray-500 text-xs">kcal</Text>
        </View>
      </View>
      <View className="flex-row gap-2">
        <MacroChip label="Prot." value={recipe.proteines} color="#10B981" />
        <MacroChip label="Gluc." value={recipe.glucides} color="#F59E0B" />
        <MacroChip label="Lip." value={recipe.lipides} color="#EF4444" />
      </View>
    </View>
  );
}

export default function AthleteNutritionPlanDetail() {
  const { planId } = useLocalSearchParams<{ planId: string }>();
  const id = Number(planId);

  const [plan, setPlan] = useState<NutritionPlan | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    fetchPlan(id)
      .then(async (p) => {
        setPlan(p);
        const allRecipes = await fetchRecipes().catch(() => []);
        setRecipes(allRecipes.filter((r) => p.recettes.includes(r.id)));
      })
      .catch((err: { message?: string }) => {
        setError(err?.message ?? "Erreur de chargement");
      })
      .finally(() => setIsLoading(false));
  }, [id]);

  const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center px-4 pt-4 pb-3 border-b border-[#2D2D2D]">
        <Pressable onPress={() => router.back()} hitSlop={12} className="mr-3">
          <Text className="text-primary text-xl">←</Text>
        </Pressable>
        <Text className="text-white font-black italic uppercase tracking-tighter text-lg flex-1" numberOfLines={1}>
          {plan?.titre ?? "Plan nutritionnel"}
        </Text>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-white font-semibold mb-2">Impossible de charger</Text>
          <Text className="text-gray-500 text-sm text-center">{error}</Text>
        </View>
      ) : (
        <FlatList
          data={recipes}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <RecipeRow recipe={item} />}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}
          ListHeaderComponent={
            <View className="mb-4">
              {plan?.image ? (
                <Image
                  source={{ uri: plan.image.startsWith("http") ? plan.image : `${BASE_URL}${plan.image}` }}
                  style={{ width: "100%", height: 180, borderRadius: 16, marginBottom: 12 }}
                  resizeMode="cover"
                />
              ) : null}
              {plan?.description ? (
                <View className="bg-card border border-border rounded-2xl px-4 py-3 mb-4">
                  <Text className="text-gray-400 text-sm leading-5">{plan.description}</Text>
                </View>
              ) : null}
              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-white font-black italic uppercase tracking-tighter text-base">
                  RECETTES ({recipes.length})
                </Text>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View className="items-center py-12">
              <Text className="text-gray-500 text-sm">Aucune recette dans ce plan</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
