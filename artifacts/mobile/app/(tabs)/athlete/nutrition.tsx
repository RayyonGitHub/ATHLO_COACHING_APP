import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useNutrition } from "@/hooks/useNutrition";
import type { NutritionPlan, Recipe } from "@/lib/types";

const ACCENT_COLORS = ["#FF6B00", "#6366F1", "#22C55E", "#F59E0B", "#EC4899", "#06B6D4"];

function computePlanMacros(plan: NutritionPlan, recipes: Recipe[]) {
  const planRecipes = recipes.filter((r) => plan.recettes.includes(r.id));
  return planRecipes.reduce(
    (acc, r) => ({
      calories: acc.calories + (r.calories ?? 0),
      proteines: acc.proteines + (r.proteines ?? 0),
      glucides: acc.glucides + (r.glucides ?? 0),
      lipides: acc.lipides + (r.lipides ?? 0),
    }),
    { calories: 0, proteines: 0, glucides: 0, lipides: 0 }
  );
}

// ---------------------------------------------------------------------------
// Summary banner
// ---------------------------------------------------------------------------

function SummaryBanner({ plans, recipes }: { plans: NutritionPlan[]; recipes: Recipe[] }) {
  const totalCals = plans.reduce((acc, plan) => {
    return acc + computePlanMacros(plan, recipes).calories;
  }, 0);

  return (
    <View
      style={{
        marginBottom: 20,
        backgroundColor: "#111111",
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "#1E1E1E",
        flexDirection: "row",
        overflow: "hidden",
      }}
    >
      <View
        style={{
          flex: 1,
          alignItems: "center",
          paddingVertical: 14,
          borderRightWidth: 1,
          borderRightColor: "#1E1E1E",
        }}
      >
        <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 22 }}>
          {plans.length}
        </Text>
        <Text style={{ color: "#6B7280", fontSize: 11, marginTop: 2 }}>Plans actifs</Text>
      </View>
      <View style={{ flex: 1, alignItems: "center", paddingVertical: 14 }}>
        <Text style={{ color: "#6366F1", fontWeight: "900", fontSize: 22 }}>
          {totalCals > 0 ? Math.round(totalCals).toLocaleString("fr-FR") : "—"}
        </Text>
        <Text style={{ color: "#6B7280", fontSize: 11, marginTop: 2 }}>Kcal totales</Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Plan card
// ---------------------------------------------------------------------------

function PlanCard({
  plan,
  recipes,
  index,
}: {
  plan: NutritionPlan;
  recipes: Recipe[];
  index: number;
}) {
  const color = ACCENT_COLORS[index % ACCENT_COLORS.length];
  const macros = computePlanMacros(plan, recipes);
  const hasMacros = plan.recettes.length > 0 && macros.calories > 0;

  return (
    <Pressable
      onPress={() => router.push(`/(tabs)/athlete/nutrition/${plan.id}` as never)}
      style={{
        backgroundColor: "#111111",
        borderRadius: 20,
        marginBottom: 12,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: "#1E1E1E",
        flexDirection: "row",
      }}
    >
      {/* Left accent bar */}
      <View style={{ width: 4, backgroundColor: color }} />

      <View style={{ flex: 1, padding: 16 }}>
        {/* Top row: icon + title + arrow */}
        <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              backgroundColor: `${color}18`,
              alignItems: "center",
              justifyContent: "center",
              marginRight: 12,
            }}
          >
            <Ionicons name="restaurant-outline" size={22} color={color} />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={{ color: "#fff", fontWeight: "700", fontSize: 15 }}
              numberOfLines={1}
            >
              {plan.titre}
            </Text>
            {plan.description ? (
              <Text
                style={{ color: "#6B7280", fontSize: 12, marginTop: 2 }}
                numberOfLines={1}
              >
                {plan.description}
              </Text>
            ) : null}
          </View>
          <Ionicons name="chevron-forward" size={18} color="#2D2D2D" style={{ marginTop: 2 }} />
        </View>

        {/* Macro strip */}
        {hasMacros ? (
          <View
            style={{
              flexDirection: "row",
              marginTop: 14,
              backgroundColor: "#1A1A1A",
              borderRadius: 12,
              padding: 10,
            }}
          >
            {[
              { label: "Kcal", value: String(Math.round(macros.calories)), color: "#FF6B00" },
              { label: "Prot", value: `${Math.round(macros.proteines)}g`, color: "#6366F1" },
              { label: "Gluc", value: `${Math.round(macros.glucides)}g`, color: "#22C55E" },
              { label: "Lip", value: `${Math.round(macros.lipides)}g`, color: "#F59E0B" },
            ].map((m) => (
              <View key={m.label} style={{ flex: 1, alignItems: "center" }}>
                <Text style={{ color: m.color, fontWeight: "900", fontSize: 14 }}>
                  {m.value}
                </Text>
                <Text style={{ color: "#4B5563", fontSize: 10, marginTop: 1 }}>{m.label}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Footer: recipe count + "Voir le plan" */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: 12,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <Ionicons name="documents-outline" size={12} color="#4B5563" />
            <Text style={{ color: "#4B5563", fontSize: 11 }}>
              {plan.recettes.length} recette{plan.recettes.length !== 1 ? "s" : ""}
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
            <Text style={{ color: color, fontSize: 11, fontWeight: "700" }}>Voir le plan</Text>
            <Ionicons name="chevron-forward" size={11} color={color} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Skeleton
// ---------------------------------------------------------------------------

function NutritionSkeleton() {
  return (
    <View style={{ paddingHorizontal: 24, paddingTop: 4 }}>
      <View
        style={{
          height: 68,
          backgroundColor: "#111111",
          borderRadius: 16,
          marginBottom: 20,
        }}
      />
      {[1, 2, 3].map((i) => (
        <View
          key={i}
          style={{
            height: 130,
            backgroundColor: "#111111",
            borderRadius: 20,
            marginBottom: 12,
          }}
        />
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function AthleteNutrition() {
  const { plans, recipes, isLoading, error, refetch } = useNutrition();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
      {/* Header */}
      <View style={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 20 }}>
        <Text
          style={{
            color: "#fff",
            fontWeight: "900",
            fontStyle: "italic",
            textTransform: "uppercase",
            letterSpacing: -1,
            fontSize: 32,
            lineHeight: 34,
          }}
        >
          NUTRITION
        </Text>
        <Text style={{ color: "#6B7280", fontSize: 13, marginTop: 4 }}>
          Vos plans nutritionnels
        </Text>
      </View>

      {isLoading ? (
        <NutritionSkeleton />
      ) : error ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 }}>
          <Ionicons name="cloud-offline-outline" size={48} color="#2D2D2D" style={{ marginBottom: 16 }} />
          <Text style={{ color: "#fff", fontWeight: "600", marginBottom: 8 }}>Impossible de charger</Text>
          <Text style={{ color: "#6B7280", fontSize: 13, textAlign: "center", marginBottom: 20 }}>{error}</Text>
          <Pressable
            onPress={refetch}
            style={{
              backgroundColor: "#FF6B00",
              borderRadius: 12,
              paddingHorizontal: 24,
              paddingVertical: 10,
            }}
          >
            <Text style={{ color: "#fff", fontWeight: "900", fontSize: 12, textTransform: "uppercase" }}>
              Réessayer
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={plans}
          keyExtractor={(item) => String(item.id)}
          ListHeaderComponent={
            plans.length > 0 ? <SummaryBanner plans={plans} recipes={recipes} /> : null
          }
          renderItem={({ item, index }) => (
            <PlanCard plan={item} recipes={recipes} index={index} />
          )}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 120 }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingTop: 80 }}>
              <Ionicons name="nutrition-outline" size={52} color="#2D2D2D" style={{ marginBottom: 16 }} />
              <Text style={{ color: "#fff", fontWeight: "600", fontSize: 16, marginBottom: 6 }}>
                Aucun plan nutritionnel
              </Text>
              <Text style={{ color: "#6B7280", fontSize: 13, textAlign: "center" }}>
                Votre coach vous assignera des plans nutritionnels ici
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
