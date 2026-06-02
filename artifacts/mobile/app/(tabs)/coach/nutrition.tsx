import BottomSheet, { BottomSheetBackdrop, BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { router } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Alert,
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useNutrition } from "@/hooks/useNutrition";
import {
  createRecipe,
  deletePlan,
  deleteRecipe,
  updatePlanJson,
  updateRecipe,
} from "@/lib/nutrition-api";
import type { NutritionPlan, Recipe, RecipeType } from "@/lib/types";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const RECIPE_TYPES: RecipeType[] = [
  "Petit-déjeuner",
  "Déjeuner",
  "Dîner",
  "Collation",
  "Pre-workout",
];

const TYPE_COLORS: Record<RecipeType, string> = {
  "Petit-déjeuner": "#F59E0B",
  "Déjeuner": "#10B981",
  "Dîner": "#6366F1",
  "Collation": "#EC4899",
  "Pre-workout": "#FF6B00",
};

// ---------------------------------------------------------------------------
// Recipe card
// ---------------------------------------------------------------------------

function RecipeCard({ recipe, onPress }: { recipe: Recipe; onPress: () => void }) {
  const color = TYPE_COLORS[recipe.type] ?? "#6B7280";
  return (
    <Pressable onPress={onPress} className="bg-card border border-border rounded-2xl px-4 py-3 mb-2">
      <View className="flex-row items-start justify-between mb-2">
        <View className="flex-1 mr-3">
          <Text className="text-white font-semibold text-sm" numberOfLines={1}>
            {recipe.nom}
          </Text>
          <View
            className="self-start mt-1 px-2 py-0.5 rounded-full"
            style={{ backgroundColor: color + "22" }}
          >
            <Text className="text-xs font-semibold" style={{ color }}>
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
        {(
          [
            { label: "P", value: recipe.proteines, color: "#10B981" },
            { label: "G", value: recipe.glucides, color: "#F59E0B" },
            { label: "L", value: recipe.lipides, color: "#EF4444" },
          ] as const
        ).map((m) => (
          <View key={m.label} className="flex-row items-center gap-1 bg-card-alt rounded-lg px-2 py-1">
            <Text className="text-xs font-bold" style={{ color: m.color }}>{m.value}g</Text>
            <Text className="text-gray-500 text-xs">{m.label}</Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Plan card
// ---------------------------------------------------------------------------

function PlanCard({ plan, onPress }: { plan: NutritionPlan; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} className="bg-card border border-border rounded-2xl px-4 py-4 mb-3 flex-row items-center">
      <View className="w-12 h-12 rounded-xl bg-primary/10 items-center justify-center mr-4">
        <Text style={{ fontSize: 24 }}>🥗</Text>
      </View>
      <View className="flex-1">
        <Text className="text-white font-bold text-base" numberOfLines={1}>
          {plan.titre}
        </Text>
        <View className="flex-row items-center mt-1 gap-3">
          <Text className="text-gray-500 text-xs">
            {plan.recettes.length} recette{plan.recettes.length !== 1 ? "s" : ""}
          </Text>
          <Text className="text-primary font-bold text-xs">{plan.prix} €</Text>
        </View>
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Recipe form sheet
// ---------------------------------------------------------------------------

function NumInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View className="flex-1">
      <Text className="text-gray-400 text-xs mb-1">{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="0"
        placeholderTextColor="#6B7280"
        keyboardType="numeric"
        style={{
          backgroundColor: "#2D2D2D",
          borderRadius: 10,
          paddingHorizontal: 12,
          paddingVertical: 10,
          color: "#fff",
          fontSize: 14,
          borderWidth: 1,
          borderColor: "#3D3D3D",
        }}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function CoachNutrition() {
  const { recipes, plans, isLoading, error, refetch } = useNutrition();
  const [activeTab, setActiveTab] = useState<"recettes" | "plans">("recettes");
  const [typeFilter, setTypeFilter] = useState<RecipeType | "Tous">("Tous");

  // Create recipe sheet
  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["70%"], []);
  const planSheetRef = useRef<BottomSheet>(null);
  const planSnapPoints = useMemo(() => ["60%", "85%"], []);
  const [nom, setNom] = useState("");
  const [recipeType, setRecipeType] = useState<RecipeType>("Petit-déjeuner");
  const [calories, setCalories] = useState("");
  const [proteines, setProteines] = useState("");
  const [glucides, setGlucides] = useState("");
  const [lipides, setLipides] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);

  const [editingPlan, setEditingPlan] = useState<NutritionPlan | null>(null);
  const [planTitle, setPlanTitle] = useState("");
  const [planDescription, setPlanDescription] = useState("");
  const [planPrice, setPlanPrice] = useState("");
  const [isSavingPlan, setIsSavingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const resetForm = () => {
    setNom("");
    setRecipeType("Petit-déjeuner");
    setCalories("");
    setProteines("");
    setGlucides("");
    setLipides("");
    setFormError(null);
    setEditingRecipe(null);
  };

  async function handleSaveRecipe() {
    if (!nom.trim()) return;
    setIsSaving(true);
    setFormError(null);
    try {
      const payload = {
        nom: nom.trim(),
        type: recipeType,
        calories: calories ? parseInt(calories, 10) : 0,
        proteines: proteines ? parseInt(proteines, 10) : 0,
        glucides: glucides ? parseInt(glucides, 10) : 0,
        lipides: lipides ? parseInt(lipides, 10) : 0,
      };
      if (editingRecipe) {
        await updateRecipe(editingRecipe.id, payload);
      } else {
        await createRecipe(payload);
      }
      resetForm();
      sheetRef.current?.close();
      void refetch();
    } catch {
      setFormError("Impossible de sauvegarder la recette.");
    } finally {
      setIsSaving(false);
    }
  }

  const handleDeleteRecipe = useCallback(() => {
    if (!editingRecipe) return;
    Alert.alert(
      "Supprimer la recette",
      "Cette action est définitive.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            setIsSaving(true);
            try {
              await deleteRecipe(editingRecipe.id);
              resetForm();
              sheetRef.current?.close();
              void refetch();
            } catch {
              setFormError("Suppression impossible.");
            } finally {
              setIsSaving(false);
            }
          },
        },
      ]
    );
  }, [editingRecipe, refetch]);

  const openEditRecipe = useCallback((recipe: Recipe) => {
    setEditingRecipe(recipe);
    setNom(recipe.nom ?? "");
    setRecipeType(recipe.type ?? "Petit-déjeuner");
    setCalories(String(recipe.calories ?? 0));
    setProteines(String(recipe.proteines ?? 0));
    setGlucides(String(recipe.glucides ?? 0));
    setLipides(String(recipe.lipides ?? 0));
    setFormError(null);
    sheetRef.current?.expand();
  }, []);

  const openEditPlan = useCallback((plan: NutritionPlan) => {
    setEditingPlan(plan);
    setPlanTitle(plan.titre ?? "");
    setPlanDescription(plan.description ?? "");
    setPlanPrice(String(plan.prix ?? ""));
    setPlanError(null);
    planSheetRef.current?.expand();
  }, []);

  const handleSavePlan = useCallback(async () => {
    if (!editingPlan) return;
    if (!planTitle.trim()) {
      setPlanError("Le titre est requis.");
      return;
    }
    const priceValue = parseFloat(planPrice.replace(",", "."));
    if (isNaN(priceValue)) {
      setPlanError("Prix invalide.");
      return;
    }
    setIsSavingPlan(true);
    setPlanError(null);
    try {
      await updatePlanJson(editingPlan.id, {
        titre: planTitle.trim(),
        description: planDescription.trim(),
        prix: priceValue,
      });
      planSheetRef.current?.close();
      void refetch();
    } catch {
      setPlanError("Impossible de mettre a jour le plan.");
    } finally {
      setIsSavingPlan(false);
    }
  }, [editingPlan, planTitle, planDescription, planPrice, refetch]);

  const handleDeletePlan = useCallback(() => {
    if (!editingPlan) return;
    Alert.alert(
      "Supprimer le plan",
      "Cette action est définitive.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            setIsSavingPlan(true);
            try {
              await deletePlan(editingPlan.id);
              planSheetRef.current?.close();
              void refetch();
            } catch {
              setPlanError("Suppression impossible.");
            } finally {
              setIsSavingPlan(false);
            }
          },
        },
      ]
    );
  }, [editingPlan, refetch]);

  const renderBackdrop = useCallback(
    (props: Parameters<typeof BottomSheetBackdrop>[0]) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.5} />
    ),
    []
  );

  const filteredRecipes = typeFilter === "Tous"
    ? recipes
    : recipes.filter((r) => r.type === typeFilter);

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="px-6 pt-6 pb-4">
        <Text className="text-white font-black italic uppercase tracking-tighter text-3xl mb-4">
          NUTRITION
        </Text>
        {/* Tab pills */}
        <View className="flex-row bg-card-alt rounded-xl p-1 border border-border">
          {(["recettes", "plans"] as const).map((tab) => (
            <Pressable
              key={tab}
              onPress={() => setActiveTab(tab)}
              className={`flex-1 py-2 rounded-lg items-center ${
                activeTab === tab ? "bg-primary" : ""
              }`}
            >
              <Text
                className={`text-xs font-black uppercase ${
                  activeTab === tab ? "text-white" : "text-gray-400"
                }`}
              >
                {tab === "recettes" ? "Recettes" : "Plans"}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-white font-semibold mb-2">Impossible de charger</Text>
          <Pressable onPress={refetch} className="bg-primary rounded-xl px-6 py-2 mt-2">
            <Text className="text-white font-black text-xs uppercase">Réessayer</Text>
          </Pressable>
        </View>
      ) : activeTab === "recettes" ? (
        <>
          {/* Type filter pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 8, gap: 8 }}
          >
            {(["Tous", ...RECIPE_TYPES] as const).map((t) => (
              <Pressable
                key={t}
                onPress={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-xl border ${
                  typeFilter === t ? "bg-primary border-primary" : "bg-card-alt border-border"
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    typeFilter === t ? "text-white" : "text-gray-400"
                  }`}
                >
                  {t}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <FlatList
            data={filteredRecipes}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => <RecipeCard recipe={item} onPress={() => openEditRecipe(item)} />}
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 120 }}
            ListEmptyComponent={
              <View className="items-center py-16">
                <Text className="text-4xl mb-4">🍽️</Text>
                <Text className="text-white font-semibold mb-1">Aucune recette</Text>
                <Text className="text-gray-500 text-sm text-center">
                  Appuyez sur + pour créer votre première recette
                </Text>
              </View>
            }
          />
        </>
      ) : (
        <FlatList
          data={plans}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <PlanCard plan={item} onPress={() => openEditPlan(item)} />}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 120 }}
          ListEmptyComponent={
            <View className="items-center py-16">
              <Text className="text-4xl mb-4">📋</Text>
              <Text className="text-white font-semibold mb-1">Aucun plan nutritionnel</Text>
              <Text className="text-gray-500 text-sm text-center">
                Appuyez sur + pour créer un plan
              </Text>
            </View>
          }
        />
      )}

      {/* FAB */}
      <Pressable
        onPress={() => {
          if (activeTab === "recettes") {
            resetForm();
            sheetRef.current?.expand();
          } else {
            router.push("/(tabs)/coach/nutrition/builder" as never);
          }
        }}
        style={{
          position: "absolute",
          bottom: 90,
          right: 24,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: "#FF6B00",
          alignItems: "center",
          justifyContent: "center",
          shadowColor: "#FF6B00",
          shadowOpacity: 0.4,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: 8,
        }}
      >
        <Text className="text-white font-black text-2xl">+</Text>
      </Pressable>

      {/* Create recipe sheet */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#1E1E1E" }}
        handleIndicatorStyle={{ backgroundColor: "#6B7280" }}
      >
        <BottomSheetScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}>
          <Text className="text-white font-black italic uppercase tracking-tighter text-lg mb-5">
            {editingRecipe ? "MODIFIER LA RECETTE" : "NOUVELLE RECETTE"}
          </Text>

          {formError && (
            <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
              <Text className="text-red-400 text-sm">{formError}</Text>
            </View>
          )}

          {/* Nom */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Nom de la recette *</Text>
            <TextInput
              value={nom}
              onChangeText={setNom}
              placeholder="ex: Omelette protéinée"
              placeholderTextColor="#6B7280"
              style={{
                backgroundColor: "#2D2D2D",
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                color: "#fff",
                fontSize: 14,
                borderWidth: 1,
                borderColor: "#3D3D3D",
              }}
            />
          </View>

          {/* Type pills */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row gap-2">
                {RECIPE_TYPES.map((t) => {
                  const active = t === recipeType;
                  const color = TYPE_COLORS[t];
                  return (
                    <Pressable
                      key={t}
                      onPress={() => setRecipeType(t)}
                      className={`px-3 py-2 rounded-xl border ${active ? "border-primary" : "border-border"}`}
                      style={{ backgroundColor: active ? color + "33" : "#2D2D2D" }}
                    >
                      <Text className="text-xs font-semibold" style={{ color: active ? color : "#9CA3AF" }}>
                        {t}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </View>

          {/* Calories */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Calories (kcal)</Text>
            <TextInput
              value={calories}
              onChangeText={setCalories}
              placeholder="0"
              placeholderTextColor="#6B7280"
              keyboardType="numeric"
              style={{
                backgroundColor: "#2D2D2D",
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                color: "#fff",
                fontSize: 14,
                borderWidth: 1,
                borderColor: "#3D3D3D",
              }}
            />
          </View>

          {/* Macros */}
          <View className="mb-6">
            <Text className="text-gray-400 text-xs mb-1.5">Macros (g)</Text>
            <View className="flex-row gap-3">
              <NumInput label="Protéines" value={proteines} onChange={setProteines} />
              <NumInput label="Glucides" value={glucides} onChange={setGlucides} />
              <NumInput label="Lipides" value={lipides} onChange={setLipides} />
            </View>
          </View>

          <Pressable
            onPress={handleSaveRecipe}
            disabled={!nom.trim() || isSaving}
            className={`bg-primary rounded-xl py-4 items-center ${
              !nom.trim() || isSaving ? "opacity-50" : ""
            }`}
          >
            {isSaving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text
                className="text-white font-black uppercase text-sm text-center px-2"
                style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
              >
                {editingRecipe ? "ENREGISTRER" : "CRÉER LA RECETTE"}
              </Text>
            )}
          </Pressable>

          {editingRecipe && (
            <Pressable
              onPress={handleDeleteRecipe}
              disabled={isSaving}
              className={`border border-red-700/40 rounded-xl py-4 items-center mt-3 ${
                isSaving ? "opacity-50" : ""
              }`}
            >
              <Text
                className="text-red-400 font-black uppercase text-sm text-center px-2"
                style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
              >
                SUPPRIMER
              </Text>
            </Pressable>
          )}
        </BottomSheetScrollView>
      </BottomSheet>

      {/* Plan edit sheet */}
      <BottomSheet
        ref={planSheetRef}
        index={-1}
        snapPoints={planSnapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#1E1E1E" }}
        handleIndicatorStyle={{ backgroundColor: "#6B7280" }}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
      >
        <BottomSheetScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}>
          <Text className="text-white font-black italic uppercase tracking-tighter text-lg mb-5">
            MODIFIER LE PLAN
          </Text>

          {planError && (
            <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
              <Text className="text-red-400 text-sm">{planError}</Text>
            </View>
          )}

          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Titre *</Text>
            <TextInput
              value={planTitle}
              onChangeText={setPlanTitle}
              placeholder="Titre"
              placeholderTextColor="#6B7280"
              style={{
                backgroundColor: "#2D2D2D",
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                color: "#fff",
                fontSize: 14,
                borderWidth: 1,
                borderColor: "#3D3D3D",
              }}
            />
          </View>

          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Description</Text>
            <TextInput
              value={planDescription}
              onChangeText={setPlanDescription}
              placeholder="Description"
              placeholderTextColor="#6B7280"
              multiline
              numberOfLines={3}
              style={{
                backgroundColor: "#2D2D2D",
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                color: "#fff",
                fontSize: 14,
                borderWidth: 1,
                borderColor: "#3D3D3D",
                minHeight: 80,
                textAlignVertical: "top",
              }}
            />
          </View>

          <View className="mb-6">
            <Text className="text-gray-400 text-xs mb-1.5">Prix (€) *</Text>
            <TextInput
              value={planPrice}
              onChangeText={setPlanPrice}
              placeholder="0.00"
              placeholderTextColor="#6B7280"
              keyboardType="decimal-pad"
              style={{
                backgroundColor: "#2D2D2D",
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                color: "#fff",
                fontSize: 14,
                borderWidth: 1,
                borderColor: "#3D3D3D",
              }}
            />
          </View>

          <Pressable
            onPress={handleSavePlan}
            disabled={isSavingPlan}
            className={`bg-primary rounded-xl py-4 items-center ${isSavingPlan ? "opacity-50" : ""}`}
          >
            {isSavingPlan ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text
                className="text-white font-black uppercase text-sm text-center px-2"
                style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
              >
                ENREGISTRER
              </Text>
            )}
          </Pressable>

          <Pressable
            onPress={handleDeletePlan}
            disabled={isSavingPlan}
            className={`border border-red-700/40 rounded-xl py-4 items-center mt-3 ${
              isSavingPlan ? "opacity-50" : ""
            }`}
          >
            <Text
              className="text-red-400 font-black uppercase text-sm text-center px-2"
              style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
            >
              SUPPRIMER LE PLAN
            </Text>
          </Pressable>
        </BottomSheetScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}
