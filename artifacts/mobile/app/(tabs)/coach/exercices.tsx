import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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

import { createExercice, deleteExercice, fetchExercices, updateExercice } from "@/lib/exercices-api";
import type { Exercice, ExerciceCategorie } from "@/lib/types";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const CATEGORIES: { value: ExerciceCategorie; label: string; icon: string }[] = [
  { value: "FORCE", label: "Force", icon: "💪" },
  { value: "CARDIO", label: "Cardio", icon: "🏃" },
  { value: "SOUPLESSE", label: "Souplesse", icon: "🧘" },
  { value: "ALTERO", label: "Haltéro", icon: "🏋️" },
  { value: "GYM", label: "Gym", icon: "🤸" },
];

const CATEGORY_COLOR: Record<ExerciceCategorie, string> = {
  FORCE: "#FF6B00",
  CARDIO: "#EF4444",
  SOUPLESSE: "#22C55E",
  ALTERO: "#6366F1",
  GYM: "#F59E0B",
};

// ---------------------------------------------------------------------------
// Exercice card (2-column)
// ---------------------------------------------------------------------------

function ExerciceCard({ item, onPress }: { item: Exercice; onPress: () => void }) {
  const color = CATEGORY_COLOR[item.categorie] ?? "#6B7280";
  const cat = CATEGORIES.find((c) => c.value === item.categorie);

  return (
    <Pressable
      onPress={onPress}
      className="flex-1 bg-card border border-border rounded-2xl p-3 m-1"
      style={({ pressed }) => [
        { borderTopWidth: 2, borderTopColor: color },
        pressed ? { backgroundColor: "#1A1A1A" } : null,
      ]}
    >
      <Text style={{ fontSize: 22, marginBottom: 6 }}>{cat?.icon ?? "🏋️"}</Text>
      <Text className="text-white font-semibold text-sm" numberOfLines={2}>
        {item.nom}
      </Text>
      {item.muscle ? (
        <Text className="text-gray-500 text-xs mt-1" numberOfLines={1}>
          {item.muscle}
        </Text>
      ) : null}
      <View
        className="rounded-md px-2 py-0.5 mt-2 self-start"
        style={{ backgroundColor: color + "20" }}
      >
        <Text style={{ color, fontSize: 9, fontWeight: "800" }}>
          {cat?.label ?? item.categorie}
        </Text>
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function CoachExercices() {
  const [exercices, setExercices] = useState<Exercice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] =
    useState<ExerciceCategorie | null>(null);

  // Form state
  const [nom, setNom] = useState("");
  const [description, setDescription] = useState("");
  const [muscle, setMuscle] = useState("");
  const [urlVideo, setUrlVideo] = useState("");
  const [formCategorie, setFormCategorie] =
    useState<ExerciceCategorie>("FORCE");
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editingExercice, setEditingExercice] = useState<Exercice | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["70%", "95%"], []);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchExercices();
      setExercices(data);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur de chargement");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    let list = exercices;
    if (activeCategory) list = list.filter((e) => e.categorie === activeCategory);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (e) =>
          e.nom.toLowerCase().includes(q) ||
          e.muscle?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [exercices, activeCategory, search]);

  const openSheet = useCallback(() => {
    setNom("");
    setDescription("");
    setMuscle("");
    setUrlVideo("");
    setFormCategorie("FORCE");
    setFormError(null);
    setEditingExercice(null);
    sheetRef.current?.expand();
  }, []);

  const openEdit = useCallback((item: Exercice) => {
    setNom(item.nom ?? "");
    setDescription(item.description ?? "");
    setMuscle(item.muscle ?? "");
    setUrlVideo(item.url_video ?? "");
    setFormCategorie(item.categorie ?? "FORCE");
    setFormError(null);
    setEditingExercice(item);
    sheetRef.current?.expand();
  }, []);

  const handleSave = useCallback(async () => {
    if (!nom.trim()) {
      setFormError("Le nom est requis.");
      return;
    }
    setIsSaving(true);
    setFormError(null);
    try {
      const payload = {
        nom: nom.trim(),
        description: description.trim() || undefined,
        categorie: formCategorie,
        muscle: muscle.trim() || undefined,
        url_video: urlVideo.trim() || undefined,
      };
      if (editingExercice) {
        await updateExercice(editingExercice.id, payload);
      } else {
        await createExercice(payload);
      }
      sheetRef.current?.close();
      load();
    } catch (err) {
      setFormError(
        (err as { message?: string })?.message ?? "Impossible de sauvegarder l'exercice."
      );
    } finally {
      setIsSaving(false);
    }
  }, [nom, description, formCategorie, muscle, urlVideo, load, editingExercice]);

  const handleDelete = useCallback(() => {
    if (!editingExercice || isDeleting) return;
    Alert.alert(
      "Supprimer l'exercice",
      "Cette action est définitive.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            setIsDeleting(true);
            try {
              await deleteExercice(editingExercice.id);
              sheetRef.current?.close();
              load();
            } catch (err) {
              setFormError(
                (err as { message?: string })?.message ?? "Suppression impossible."
              );
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  }, [editingExercice, isDeleting, load]);

  const renderBackdrop = useCallback(
    (props: Parameters<typeof BottomSheetBackdrop>[0]) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.6}
      />
    ),
    []
  );

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="px-6 pt-6 pb-3">
        <Text className="text-white font-black italic uppercase tracking-tighter text-3xl mb-4">
          EXERCICES
        </Text>

        {/* Search */}
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher un exercice…"
          placeholderTextColor="#6B7280"
          style={{
            backgroundColor: "#1E1E1E",
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 10,
            color: "#fff",
            fontSize: 14,
            borderWidth: 1,
            borderColor: "#2D2D2D",
            marginBottom: 12,
          }}
        />

        {/* Category pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          <Pressable
            onPress={() => setActiveCategory(null)}
            className={`px-3 py-1.5 rounded-full border ${
              activeCategory === null
                ? "bg-primary border-primary"
                : "bg-card border-border"
            }`}
          >
            <Text
              className={`text-xs font-bold ${
                activeCategory === null ? "text-white" : "text-gray-400"
              }`}
            >
              Tous
            </Text>
          </Pressable>
          {CATEGORIES.map((cat) => (
            <Pressable
              key={cat.value}
              onPress={() =>
                setActiveCategory(
                  activeCategory === cat.value ? null : cat.value
                )
              }
              className={`flex-row items-center px-3 py-1.5 rounded-full border gap-1 ${
                activeCategory === cat.value
                  ? "border-primary"
                  : "bg-card border-border"
              }`}
              style={
                activeCategory === cat.value
                  ? { backgroundColor: CATEGORY_COLOR[cat.value] + "20" }
                  : undefined
              }
            >
              <Text style={{ fontSize: 12 }}>{cat.icon}</Text>
              <Text
                className="text-xs font-bold"
                style={
                  activeCategory === cat.value
                    ? { color: CATEGORY_COLOR[cat.value] }
                    : { color: "#9CA3AF" }
                }
              >
                {cat.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* List */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-white font-semibold mb-2">
            Impossible de charger
          </Text>
          <Text className="text-gray-500 text-sm text-center mb-4">{error}</Text>
          <Pressable onPress={load} className="bg-primary rounded-xl px-6 py-2">
            <Text className="text-white font-black text-xs uppercase">
              Réessayer
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          renderItem={({ item }) => (
            <ExerciceCard item={item} onPress={() => openEdit(item)} />
          )}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: 100,
            paddingTop: 4,
          }}
          columnWrapperStyle={{ gap: 0 }}
          refreshing={false}
          onRefresh={load}
          ListEmptyComponent={
            <View className="items-center py-16">
              <Text className="text-5xl mb-4">🏋️</Text>
              <Text className="text-white font-semibold mb-1">
                {search || activeCategory
                  ? "Aucun résultat"
                  : "Aucun exercice"}
              </Text>
              <Text className="text-gray-500 text-sm text-center">
                {search || activeCategory
                  ? "Essayez d'autres critères"
                  : "Ajoutez votre premier exercice avec le bouton +"}
              </Text>
            </View>
          }
        />
      )}

      {/* FAB */}
      <Pressable
        onPress={openSheet}
        style={{ position: "absolute", bottom: 24, right: 24 }}
        className="w-14 h-14 rounded-full bg-primary items-center justify-center"
      >
        <Text className="text-white text-3xl font-light" style={{ lineHeight: 36 }}>
          +
        </Text>
      </Pressable>

      {/* Creation BottomSheet */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#1E1E1E" }}
        handleIndicatorStyle={{ backgroundColor: "#6B7280" }}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
        >
          <Text className="text-white font-black italic uppercase tracking-tighter text-xl mb-6">
            {editingExercice ? "MODIFIER L'EXERCICE" : "NOUVEL EXERCICE"}
          </Text>

          {formError && (
            <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
              <Text className="text-red-400 text-sm">{formError}</Text>
            </View>
          )}

          {/* Nom */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Nom *</Text>
            <TextInput
              value={nom}
              onChangeText={setNom}
              placeholder="ex: Squat barre"
              placeholderTextColor="#6B7280"
              style={inputStyle}
            />
          </View>

          {/* Description */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Description</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Description technique…"
              placeholderTextColor="#6B7280"
              multiline
              numberOfLines={2}
              style={{ ...inputStyle, minHeight: 64, textAlignVertical: "top" }}
            />
          </View>

          {/* Catégorie */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-2">Catégorie</Text>
            <View className="flex-row flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
                const active = formCategorie === cat.value;
                const color = CATEGORY_COLOR[cat.value];
                return (
                  <Pressable
                    key={cat.value}
                    onPress={() => setFormCategorie(cat.value)}
                    className="flex-row items-center px-3 py-2 rounded-xl border gap-1"
                    style={{
                      borderColor: active ? color : "#3D3D3D",
                      backgroundColor: active ? color + "20" : "#2D2D2D",
                    }}
                  >
                    <Text style={{ fontSize: 14 }}>{cat.icon}</Text>
                    <Text
                      className="text-xs font-bold"
                      style={{ color: active ? color : "#9CA3AF" }}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Muscle */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Muscle ciblé</Text>
            <TextInput
              value={muscle}
              onChangeText={setMuscle}
              placeholder="ex: Quadriceps, Ischio…"
              placeholderTextColor="#6B7280"
              style={inputStyle}
            />
          </View>

          {/* URL vidéo */}
          <View className="mb-6">
            <Text className="text-gray-400 text-xs mb-1.5">URL vidéo</Text>
            <TextInput
              value={urlVideo}
              onChangeText={setUrlVideo}
              placeholder="https://…"
              placeholderTextColor="#6B7280"
              autoCapitalize="none"
              keyboardType="url"
              style={inputStyle}
            />
          </View>

          <Pressable
            onPress={handleSave}
            disabled={isSaving || isDeleting}
            className={`bg-primary rounded-xl py-4 items-center ${isSaving || isDeleting ? "opacity-60" : ""}`}
            style={{ minHeight: 52, justifyContent: "center" }}
          >
            {isSaving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text
                className="text-white font-black uppercase text-sm text-center px-2"
                style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
              >
                {editingExercice ? "Enregistrer" : "Ajouter l'exercice"}
              </Text>
            )}
          </Pressable>

          {editingExercice && (
            <Pressable
              onPress={handleDelete}
              disabled={isSaving || isDeleting}
              className={`border border-red-700/40 rounded-xl py-4 items-center mt-3 ${isSaving || isDeleting ? "opacity-60" : ""}`}
              style={{ minHeight: 52, justifyContent: "center" }}
            >
              {isDeleting ? (
                <ActivityIndicator color="#EF4444" />
              ) : (
                <Text
                  className="text-red-400 font-black uppercase text-sm text-center px-2"
                  style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
                >
                  Supprimer
                </Text>
              )}
            </Pressable>
          )}
        </BottomSheetScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}

const inputStyle = {
  backgroundColor: "#2D2D2D",
  borderRadius: 12,
  paddingHorizontal: 12,
  paddingVertical: 12,
  color: "#fff",
  fontSize: 14,
  borderWidth: 1,
  borderColor: "#3D3D3D",
} as const;
