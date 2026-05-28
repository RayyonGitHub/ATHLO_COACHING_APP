import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { createPlanJson, fetchRecipes, patchPlanImage } from "@/lib/nutrition-api";
import type { Recipe } from "@/lib/types";

const TYPE_COLORS: Record<string, string> = {
  "Petit-déjeuner": "#F59E0B",
  "Déjeuner": "#10B981",
  "Dîner": "#6366F1",
  "Collation": "#EC4899",
  "Pre-workout": "#FF6B00",
};

// ---------------------------------------------------------------------------
// Macro totals calculator
// ---------------------------------------------------------------------------

function calcTotals(recipes: Recipe[], selectedIds: Set<number>) {
  return recipes
    .filter((r) => selectedIds.has(r.id))
    .reduce(
      (acc, r) => ({
        calories: acc.calories + r.calories,
        proteines: acc.proteines + r.proteines,
        glucides: acc.glucides + r.glucides,
        lipides: acc.lipides + r.lipides,
      }),
      { calories: 0, proteines: 0, glucides: 0, lipides: 0 }
    );
}

// ---------------------------------------------------------------------------
// Recipe picker row
// ---------------------------------------------------------------------------

function RecipePickerRow({
  recipe,
  selected,
  onToggle,
}: {
  recipe: Recipe;
  selected: boolean;
  onToggle: () => void;
}) {
  const color = TYPE_COLORS[recipe.type] ?? "#6B7280";
  return (
    <Pressable
      onPress={onToggle}
      className={`flex-row items-center px-4 py-3 mb-2 rounded-xl border ${
        selected ? "bg-primary/10 border-primary" : "bg-card-alt border-border"
      }`}
    >
      <View
        className={`w-5 h-5 rounded-md border mr-3 items-center justify-center ${
          selected ? "bg-primary border-primary" : "border-gray-500"
        }`}
      >
        {selected && <Text className="text-white text-xs font-black">✓</Text>}
      </View>
      <View className="flex-1">
        <Text className="text-white text-sm font-semibold" numberOfLines={1}>
          {recipe.nom}
        </Text>
        <View className="flex-row items-center gap-2 mt-0.5">
          <Text className="text-xs font-semibold" style={{ color }}>{recipe.type}</Text>
          <Text className="text-gray-500 text-xs">{recipe.calories} kcal</Text>
        </View>
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function NutritionBuilder() {
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [prix, setPrix] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string>("image.jpg");
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [isLoadingRecipes, setIsLoadingRecipes] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchRecipes()
      .then(setRecipes)
      .catch(() => {})
      .finally(() => setIsLoadingRecipes(false));
  }, []);

  async function pickImage() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission requise", "L'accès à la galerie est nécessaire.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setImageUri(asset.uri);
      setImageFileName(asset.fileName ?? asset.uri.split("/").pop() ?? "image.jpg");
    }
  }

  function toggleRecipe(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  async function handleSave() {
    if (!titre.trim() || !prix.trim()) {
      Alert.alert("Champs requis", "Le titre et le prix sont obligatoires.");
      return;
    }
    if (selectedIds.size === 0) {
      Alert.alert("Recettes requises", "Veuillez sélectionner au moins une recette.");
      return;
    }

    const prixNum = parseFloat(prix.trim().replace(",", "."));
    if (isNaN(prixNum)) {
      Alert.alert("Prix invalide", "Veuillez entrer un montant valide.");
      return;
    }

    setIsSaving(true);
    try {
      const plan = await createPlanJson({
        titre: titre.trim(),
        description: description.trim(),
        prix: prixNum,
        recettes: [...selectedIds],
      });

      if (imageUri) {
        const formData = new FormData();
        if (Platform.OS === "web") {
          const response = await fetch(imageUri);
          const blob = await response.blob();
          formData.append("image", blob, imageFileName);
        } else {
          const ext = imageFileName.split(".").pop()?.toLowerCase() ?? "jpg";
          formData.append("image", {
            uri: imageUri,
            name: imageFileName,
            type: ext === "png" ? "image/png" : "image/jpeg",
          } as unknown as Blob);
        }
        await patchPlanImage(plan.id, formData);
      }

      router.back();
    } catch (err) {
      Alert.alert("Erreur", (err as { message?: string })?.message ?? "Impossible de créer le plan.");
    } finally {
      setIsSaving(false);
    }
  }

  const totals = calcTotals(recipes, selectedIds);
  const selectedRecipes = recipes.filter((r) => selectedIds.has(r.id));

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      {/* Header */}
      <View className="flex-row items-center px-4 pt-4 pb-3 border-b border-[#2D2D2D]">
        <Pressable onPress={() => router.back()} hitSlop={12} className="mr-3">
          <Text className="text-primary text-xl">←</Text>
        </Pressable>
        <Text className="text-white font-black italic uppercase tracking-tighter text-lg flex-1">
          CRÉER UN PLAN
        </Text>
        <Pressable
          onPress={handleSave}
          disabled={isSaving || !titre.trim() || !prix.trim() || selectedIds.size === 0}
          className={`bg-primary rounded-xl px-4 py-2 ${
            isSaving || !titre.trim() || !prix.trim() || selectedIds.size === 0 ? "opacity-50" : ""
          }`}
          style={{ flexShrink: 1 }}
        >
          {isSaving ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text
              className="text-white font-black text-xs uppercase text-center"
              style={{ maxWidth: "100%", flexShrink: 1, lineHeight: 16 }}
            >
              Sauvegarder repas
            </Text>
          )}
        </Pressable>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Infos du plan */}
          <View className="bg-card border border-border rounded-2xl p-4 mt-4 mb-4">
            <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-4">
              INFORMATIONS
            </Text>

            <View className="mb-3">
              <Text className="text-gray-400 text-xs mb-1.5">Titre *</Text>
              <TextInput
                value={titre}
                onChangeText={setTitre}
                placeholder="ex: Plan prise de masse"
                placeholderTextColor="#6B7280"
                className="bg-card-alt rounded-xl px-3 py-3 text-white text-sm border border-border"
              />
            </View>

            <View className="mb-3">
              <Text className="text-gray-400 text-xs mb-1.5">Description</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Décrivez votre plan nutritionnel…"
                placeholderTextColor="#6B7280"
                multiline
                numberOfLines={3}
                style={{ minHeight: 80, textAlignVertical: "top" }}
                className="bg-card-alt rounded-xl px-3 py-3 text-white text-sm border border-border"
              />
            </View>

            <View className="mb-4">
              <Text className="text-gray-400 text-xs mb-1.5">Prix (€) *</Text>
              <TextInput
                value={prix}
                onChangeText={setPrix}
                placeholder="0.00"
                placeholderTextColor="#6B7280"
                keyboardType="decimal-pad"
                className="bg-card-alt rounded-xl px-3 py-3 text-white text-sm border border-border"
              />
            </View>

            {/* Image picker */}
            <Pressable
              onPress={pickImage}
              className="border border-dashed border-border rounded-xl py-4 items-center"
            >
              {imageUri ? (
                <Image
                  source={{ uri: imageUri }}
                  style={{ width: "100%", height: 140, borderRadius: 12 }}
                  resizeMode="cover"
                />
              ) : (
                <>
                  <Text style={{ fontSize: 28 }}>🖼️</Text>
                  <Text className="text-gray-400 text-sm mt-2 font-semibold">Ajouter une photo</Text>
                  <Text className="text-gray-600 text-xs mt-0.5">Optionnel — 16:9 recommandé</Text>
                </>
              )}
            </Pressable>
          </View>

          {/* Plan en cours — totaux */}
          {selectedIds.size > 0 && (
            <View className="bg-primary/10 border border-primary/30 rounded-2xl p-4 mb-4">
              <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-3">
                PLAN EN COURS ({selectedIds.size} recette{selectedIds.size > 1 ? "s" : ""})
              </Text>
              <View className="flex-row gap-2 mb-3">
                {(
                  [
                    { label: "Calories", value: totals.calories, unit: "kcal", color: "#FF6B00" },
                    { label: "Protéines", value: totals.proteines, unit: "g", color: "#10B981" },
                    { label: "Glucides", value: totals.glucides, unit: "g", color: "#F59E0B" },
                    { label: "Lipides", value: totals.lipides, unit: "g", color: "#EF4444" },
                  ] as const
                ).map((m) => (
                  <View key={m.label} className="flex-1 items-center bg-card rounded-xl py-2">
                    <Text className="font-black text-sm" style={{ color: m.color }}>
                      {m.value}
                    </Text>
                    <Text className="text-gray-500 text-xs">{m.unit}</Text>
                  </View>
                ))}
              </View>
              {selectedRecipes.map((r) => (
                <View key={r.id} className="flex-row items-center bg-card rounded-xl px-3 py-2 mb-1.5">
                  <Text className="text-white text-xs flex-1" numberOfLines={1}>{r.nom}</Text>
                  <Pressable onPress={() => toggleRecipe(r.id)} hitSlop={8}>
                    <Text className="text-red-400 text-xs font-bold">✕</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          {/* Recettes disponibles */}
          <View className="mb-4">
            <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-3">
              RECETTES DISPONIBLES
            </Text>
            {isLoadingRecipes ? (
              <ActivityIndicator color="#FF6B00" />
            ) : recipes.length === 0 ? (
              <View className="items-center py-8 bg-card border border-border rounded-2xl">
                <Text className="text-gray-500 text-sm">Aucune recette disponible</Text>
                <Text className="text-gray-600 text-xs mt-1">
                  Créez des recettes dans l'onglet Recettes
                </Text>
              </View>
            ) : (
              recipes.map((recipe) => (
                <RecipePickerRow
                  key={recipe.id}
                  recipe={recipe}
                  selected={selectedIds.has(recipe.id)}
                  onToggle={() => toggleRecipe(recipe.id)}
                />
              ))
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
