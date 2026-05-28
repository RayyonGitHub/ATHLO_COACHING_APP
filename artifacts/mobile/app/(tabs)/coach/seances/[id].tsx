import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetFlatList,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { router, useLocalSearchParams } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { createExercice, fetchExercices } from "@/lib/exercices-api";
import { fetchSeanceDetail, updateSeanceExercices } from "@/lib/programs-api";
import type { Exercice, ExerciceCategorie, SeanceDetail, SeanceExerciceInput, SeanceExerciceItem } from "@/lib/types";

// ---------------------------------------------------------------------------
// Types locaux
// ---------------------------------------------------------------------------

interface DraftExercice extends SeanceExerciceInput {
  nom: string;
}

// ---------------------------------------------------------------------------
// Composant: ligne d'un exercice dans la séance
// ---------------------------------------------------------------------------

function ExerciceRow({
  item,
  index,
  onEdit,
  onDelete,
}: {
  item: DraftExercice;
  index: number;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <View className="bg-card border border-border rounded-2xl px-4 py-3 mb-2">
      <View className="flex-row items-start">
        <View className="w-6 h-6 rounded-full bg-primary/20 items-center justify-center mr-3 mt-0.5">
          <Text className="text-primary text-xs font-black">{index + 1}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-white font-semibold text-sm">{item.nom}</Text>
          <View className="flex-row gap-3 mt-1.5 flex-wrap">
            <View className="bg-[#2D2D2D] rounded-lg px-2 py-0.5">
              <Text className="text-gray-400 text-xs">{item.series} séries</Text>
            </View>
            <View className="bg-[#2D2D2D] rounded-lg px-2 py-0.5">
              <Text className="text-gray-400 text-xs">{item.repetitions} reps</Text>
            </View>
            {item.poids ? (
              <View className="bg-[#2D2D2D] rounded-lg px-2 py-0.5">
                <Text className="text-gray-400 text-xs">{item.poids}</Text>
              </View>
            ) : null}
            <View className="bg-[#2D2D2D] rounded-lg px-2 py-0.5">
              <Text className="text-gray-400 text-xs">repos {item.repos}</Text>
            </View>
          </View>
        </View>
        <View className="flex-row gap-2 ml-2">
          <Pressable
            onPress={onEdit}
            className="bg-[#2D2D2D] rounded-lg px-2.5 py-1.5"
            hitSlop={8}
          >
            <Text className="text-gray-400 text-xs">Éditer</Text>
          </Pressable>
          <Pressable
            onPress={onDelete}
            className="bg-red-900/30 border border-red-700/30 rounded-lg px-2.5 py-1.5"
            hitSlop={8}
          >
            <Text className="text-red-400 text-xs">✕</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Composant: ligne d'un exercice dans le picker
// ---------------------------------------------------------------------------

function ExercicePickerRow({
  item,
  onSelect,
}: {
  item: Exercice;
  onSelect: () => void;
}) {
  return (
    <Pressable
      onPress={onSelect}
      className="flex-row items-center bg-[#2D2D2D] border border-[#3D3D3D] rounded-xl px-4 py-3 mb-2"
    >
      <View className="flex-1">
        <Text className="text-white font-semibold text-sm">{item.nom}</Text>
        {item.muscle ? (
          <Text className="text-gray-500 text-xs mt-0.5">{item.muscle}</Text>
        ) : null}
      </View>
      <View className="bg-[#1E1E1E] rounded-lg px-2 py-0.5 mr-3">
        <Text className="text-gray-400 text-xs">{item.categorie}</Text>
      </View>
      <Text className="text-primary text-sm">+</Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Mini-formulaire d'un exercice (series, reps, poids, repos)
// ---------------------------------------------------------------------------

function ExerciceForm({
  values,
  onChange,
}: {
  values: { series: string; repetitions: string; poids: string; repos: string };
  onChange: (key: string, val: string) => void;
}) {
  const inputStyle = {
    backgroundColor: "#2D2D2D",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: "#fff",
    fontSize: 13,
    borderWidth: 1,
    borderColor: "#3D3D3D",
    flex: 1,
  } as const;

  return (
    <View>
      <View className="flex-row gap-2 mb-3">
        <View className="flex-1">
          <Text className="text-gray-400 text-xs mb-1">Séries</Text>
          <TextInput
            value={values.series}
            onChangeText={(v) => onChange("series", v)}
            keyboardType="numeric"
            placeholderTextColor="#6B7280"
            style={inputStyle}
          />
        </View>
        <View className="flex-1">
          <Text className="text-gray-400 text-xs mb-1">Répétitions</Text>
          <TextInput
            value={values.repetitions}
            onChangeText={(v) => onChange("repetitions", v)}
            placeholder="ex: 10 ou 8-12"
            placeholderTextColor="#6B7280"
            style={inputStyle}
          />
        </View>
      </View>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <Text className="text-gray-400 text-xs mb-1">Poids</Text>
          <TextInput
            value={values.poids}
            onChangeText={(v) => onChange("poids", v)}
            placeholder="ex: 60kg"
            placeholderTextColor="#6B7280"
            style={inputStyle}
          />
        </View>
        <View className="flex-1">
          <Text className="text-gray-400 text-xs mb-1">Repos</Text>
          <TextInput
            value={values.repos}
            onChangeText={(v) => onChange("repos", v)}
            placeholder="ex: 60s"
            placeholderTextColor="#6B7280"
            style={inputStyle}
          />
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Screen principal
// ---------------------------------------------------------------------------

type SheetMode = "picker" | "config" | "create";

const CATEGORIES: ExerciceCategorie[] = ["FORCE", "CARDIO", "SOUPLESSE", "ALTERO", "GYM"];
const CATEGORIE_LABELS: Record<ExerciceCategorie, string> = {
  FORCE: "Force",
  CARDIO: "Cardio",
  SOUPLESSE: "Souplesse",
  ALTERO: "Haltérophilie",
  GYM: "Gym",
};

export default function SeanceExercicesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const seanceId = Number(id);

  const [seance, setSeance] = useState<SeanceDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [draft, setDraft] = useState<DraftExercice[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Exercice picker state
  const [allExercices, setAllExercices] = useState<Exercice[]>([]);
  const [exoSearch, setExoSearch] = useState("");
  const [sheetMode, setSheetMode] = useState<SheetMode>("picker");
  const [pendingExo, setPendingExo] = useState<Exercice | null>(null);
  const [configValues, setConfigValues] = useState({
    series: "3",
    repetitions: "10",
    poids: "",
    repos: "60s",
  });
  const [editIndex, setEditIndex] = useState<number | null>(null);

  const [createForm, setCreateForm] = useState({
    nom: "",
    categorie: "FORCE" as ExerciceCategorie,
    muscle: "",
    description: "",
  });
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["60%", "90%"], []);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchSeanceDetail(seanceId);
      setSeance(data);
      const exercices = (data.exercices ?? []) as SeanceExerciceItem[];
      setDraft(
        exercices.map((e) => ({
          exercice_id: e.exercice_id ?? 0,
          nom: e.nom,
          series: e.series,
          repetitions: e.repetitions,
          poids: e.poids ?? "",
          repos: e.repos,
          ordre: e.ordre,
        }))
      );
      setIsDirty(false);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur de chargement");
    } finally {
      setIsLoading(false);
    }
  }, [seanceId]);

  useEffect(() => {
    load();
    fetchExercices().then(setAllExercices).catch(() => {});
  }, [load]);

  const filteredExos = useMemo(() => {
    const q = exoSearch.trim().toLowerCase();
    if (!q) return allExercices;
    return allExercices.filter(
      (e) =>
        e.nom.toLowerCase().includes(q) ||
        (e.muscle?.toLowerCase().includes(q) ?? false) ||
        e.categorie.toLowerCase().includes(q)
    );
  }, [allExercices, exoSearch]);

  const openPicker = useCallback(() => {
    setSheetMode("picker");
    setExoSearch("");
    setPendingExo(null);
    setEditIndex(null);
    sheetRef.current?.expand();
  }, []);

  const openEdit = useCallback(
    (index: number) => {
      const item = draft[index];
      setEditIndex(index);
      setPendingExo(null);
      setConfigValues({
        series: String(item.series),
        repetitions: item.repetitions,
        poids: item.poids ?? "",
        repos: item.repos,
      });
      setSheetMode("config");
      sheetRef.current?.expand();
    },
    [draft]
  );

  const handleSelectExo = useCallback((exo: Exercice) => {
    setPendingExo(exo);
    setConfigValues({ series: "3", repetitions: "10", poids: "", repos: "60s" });
    setSheetMode("config");
  }, []);

  const openCreateForm = useCallback(() => {
    setCreateForm({ nom: "", categorie: "FORCE", muscle: "", description: "" });
    setCreateError(null);
    setSheetMode("create");
  }, []);

  const handleCreateExo = useCallback(async () => {
    if (!createForm.nom.trim()) {
      setCreateError("Le nom est requis.");
      return;
    }
    setIsCreating(true);
    setCreateError(null);
    try {
      const newExo = await createExercice({
        nom: createForm.nom.trim(),
        categorie: createForm.categorie,
        muscle: createForm.muscle.trim() || undefined,
        description: createForm.description.trim() || undefined,
      });
      setAllExercices((prev) => [newExo, ...prev]);
      setPendingExo(newExo);
      setConfigValues({ series: "3", repetitions: "10", poids: "", repos: "60s" });
      setEditIndex(null);
      setSheetMode("config");
    } catch {
      setCreateError("Impossible de créer l'exercice. Réessayez.");
    } finally {
      setIsCreating(false);
    }
  }, [createForm]);

  const handleConfigChange = useCallback((key: string, val: string) => {
    setConfigValues((prev) => ({ ...prev, [key]: val }));
  }, []);

  const handleConfirmConfig = useCallback(() => {
    const series = Math.max(1, parseInt(configValues.series) || 3);
    const input: DraftExercice = pendingExo
      ? {
          exercice_id: pendingExo.id,
          nom: pendingExo.nom,
          series,
          repetitions: configValues.repetitions || "10",
          poids: configValues.poids,
          repos: configValues.repos || "60s",
          ordre: draft.length + 1,
        }
      : {
          ...draft[editIndex!],
          series,
          repetitions: configValues.repetitions || "10",
          poids: configValues.poids,
          repos: configValues.repos || "60s",
        };

    if (editIndex !== null) {
      setDraft((prev) => prev.map((d, i) => (i === editIndex ? input : d)));
    } else {
      setDraft((prev) => [...prev, input]);
    }
    setIsDirty(true);
    sheetRef.current?.close();
  }, [pendingExo, configValues, draft, editIndex]);

  const handleDelete = useCallback((index: number) => {
    setDraft((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.map((d, i) => ({ ...d, ordre: i + 1 }));
    });
    setIsDirty(true);
  }, []);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    setSaveError(null);
    try {
      const payload = draft.map((d, i) => ({
        exercice_id: d.exercice_id,
        series: d.series,
        repetitions: d.repetitions,
        poids: d.poids,
        repos: d.repos,
        ordre: i + 1,
      }));
      await updateSeanceExercices(seanceId, payload, seance?.titre);
      setIsDirty(false);
    } catch (err) {
      setSaveError(
        (err as { message?: string })?.message ?? "Erreur lors de la sauvegarde."
      );
    } finally {
      setIsSaving(false);
    }
  }, [draft, seanceId, seance]);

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
      <View className="flex-row items-center px-6 pt-6 pb-4">
        <Pressable
          onPress={() =>
            seance?.programme
              ? router.push(`/(tabs)/coach/programmes/${seance.programme}` as never)
              : router.push("/(tabs)/coach/programmes" as never)
          }
          className="mr-4"
          hitSlop={12}
        >
          <Text className="text-primary text-xl">←</Text>
        </Pressable>
        <View className="flex-1">
          <Text
            className="text-white font-black italic uppercase tracking-tighter text-xl"
            numberOfLines={1}
          >
            {seance?.titre ?? "SÉANCE"}
          </Text>
          {seance?.programme_titre ? (
            <Text className="text-gray-500 text-xs mt-0.5">
              {seance.programme_titre}
            </Text>
          ) : null}
        </View>
        {isDirty && (
          <Pressable
            onPress={handleSave}
            disabled={isSaving}
            className={`bg-primary rounded-xl px-4 py-2 ${isSaving ? "opacity-60" : ""}`}
            style={{ minHeight: 38, justifyContent: "center" }}
          >
            {isSaving ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text className="text-white font-black text-xs uppercase text-center" numberOfLines={1}>
                Sauvegarder
              </Text>
            )}
          </Pressable>
        )}
      </View>

      {saveError && (
        <View className="mx-6 bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-3">
          <Text className="text-red-400 text-sm">{saveError}</Text>
        </View>
      )}

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-white font-semibold mb-2">Impossible de charger</Text>
          <Text className="text-gray-500 text-sm text-center mb-4">{error}</Text>
          <Pressable onPress={load} className="bg-primary rounded-xl px-6 py-2">
            <Text className="text-white font-black text-xs uppercase">Réessayer</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={draft}
          keyExtractor={(_, i) => String(i)}
          renderItem={({ item, index }) => (
            <ExerciceRow
              item={item}
              index={index}
              onEdit={() => openEdit(index)}
              onDelete={() => handleDelete(index)}
            />
          )}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 120 }}
          ListHeaderComponent={
            <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-3">
              EXERCICES ({draft.length})
            </Text>
          }
          ListEmptyComponent={
            <View className="items-center py-16">
              <Text className="text-5xl mb-4">🏋️</Text>
              <Text className="text-white font-semibold mb-1">
                Aucun exercice
              </Text>
              <Text className="text-gray-500 text-sm text-center">
                Appuyez sur + pour ajouter des exercices à cette séance
              </Text>
            </View>
          }
        />
      )}

      {/* FAB: ajouter exercice */}
      {!isLoading && !error && (
        <Pressable
          onPress={openPicker}
          style={{ position: "absolute", bottom: 24, right: 24 }}
          className="w-14 h-14 rounded-full bg-primary items-center justify-center shadow-lg"
        >
          <Text className="text-white text-3xl font-light" style={{ lineHeight: 36 }}>
            +
          </Text>
        </Pressable>
      )}

      {/* BottomSheet: picker ou config */}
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
        {sheetMode === "picker" ? (
          <>
            <View className="px-6 pb-3">
              <Text className="text-white font-black italic uppercase tracking-tighter text-lg mb-3">
                CHOISIR UN EXERCICE
              </Text>
              <TextInput
                value={exoSearch}
                onChangeText={setExoSearch}
                placeholder="Rechercher..."
                placeholderTextColor="#6B7280"
                style={{
                  backgroundColor: "#2D2D2D",
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  color: "#fff",
                  fontSize: 14,
                  borderWidth: 1,
                  borderColor: "#3D3D3D",
                  marginBottom: 10,
                }}
              />
              <Pressable
                onPress={openCreateForm}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: pressed ? "#FF6B0022" : "#FF6B0015",
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: "#FF6B0040",
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                })}
              >
                <Text style={{ color: "#FF6B00", fontSize: 18, marginRight: 8 }}>+</Text>
                <Text style={{ color: "#FF6B00", fontWeight: "700", fontSize: 13, flexShrink: 1 }}>
                  Créer un nouvel exercice
                </Text>
              </Pressable>
            </View>
            <BottomSheetFlatList
              data={filteredExos}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => (
                <ExercicePickerRow
                  item={item}
                  onSelect={() => handleSelectExo(item)}
                />
              )}
              contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
              ListEmptyComponent={
                <View className="items-center py-8">
                  <Text className="text-gray-500 text-sm">
                    {allExercices.length === 0
                      ? "Chargement..."
                      : "Aucun exercice trouvé"}
                  </Text>
                </View>
              }
            />
          </>
        ) : sheetMode === "create" ? (
          <BottomSheetScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}>
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 20 }}>
              <Pressable onPress={() => setSheetMode("picker")} hitSlop={12}>
                <Text className="text-primary text-xl mr-3">←</Text>
              </Pressable>
              <Text className="text-white font-black italic uppercase tracking-tighter text-base">
                NOUVEL EXERCICE
              </Text>
            </View>

            {createError && (
              <View style={{ backgroundColor: "#7F1D1D40", borderWidth: 1, borderColor: "#EF444440", borderRadius: 10, padding: 10, marginBottom: 12 }}>
                <Text style={{ color: "#F87171", fontSize: 13 }}>{createError}</Text>
              </View>
            )}

            <View style={{ marginBottom: 14 }}>
              <Text style={{ color: "#9CA3AF", fontSize: 12, marginBottom: 6 }}>Nom *</Text>
              <TextInput
                value={createForm.nom}
                onChangeText={(v) => setCreateForm((f) => ({ ...f, nom: v }))}
                placeholder="ex: Squat bulgare"
                placeholderTextColor="#6B7280"
                style={{ backgroundColor: "#2D2D2D", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: "#fff", fontSize: 14, borderWidth: 1, borderColor: "#3D3D3D" }}
              />
            </View>

            <View style={{ marginBottom: 14 }}>
              <Text style={{ color: "#9CA3AF", fontSize: 12, marginBottom: 6 }}>Catégorie</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {CATEGORIES.map((cat) => (
                  <Pressable
                    key={cat}
                    onPress={() => setCreateForm((f) => ({ ...f, categorie: cat }))}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 10,
                      borderWidth: 1,
                      backgroundColor: createForm.categorie === cat ? "#FF6B0020" : "#2D2D2D",
                      borderColor: createForm.categorie === cat ? "#FF6B00" : "#3D3D3D",
                    }}
                  >
                    <Text style={{ color: createForm.categorie === cat ? "#FF6B00" : "#9CA3AF", fontSize: 13, fontWeight: "600" }}>
                      {CATEGORIE_LABELS[cat]}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={{ marginBottom: 14 }}>
              <Text style={{ color: "#9CA3AF", fontSize: 12, marginBottom: 6 }}>Muscle ciblé (optionnel)</Text>
              <TextInput
                value={createForm.muscle}
                onChangeText={(v) => setCreateForm((f) => ({ ...f, muscle: v }))}
                placeholder="ex: Quadriceps, Biceps..."
                placeholderTextColor="#6B7280"
                style={{ backgroundColor: "#2D2D2D", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: "#fff", fontSize: 14, borderWidth: 1, borderColor: "#3D3D3D" }}
              />
            </View>

            <View style={{ marginBottom: 20 }}>
              <Text style={{ color: "#9CA3AF", fontSize: 12, marginBottom: 6 }}>Description (optionnel)</Text>
              <TextInput
                value={createForm.description}
                onChangeText={(v) => setCreateForm((f) => ({ ...f, description: v }))}
                placeholder="Instructions, variantes..."
                placeholderTextColor="#6B7280"
                multiline
                numberOfLines={3}
                style={{ backgroundColor: "#2D2D2D", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: "#fff", fontSize: 14, borderWidth: 1, borderColor: "#3D3D3D", textAlignVertical: "top", minHeight: 72 }}
              />
            </View>

            <Pressable
              onPress={handleCreateExo}
              disabled={isCreating}
              style={{ backgroundColor: "#FF6B00", borderRadius: 14, paddingVertical: 14, alignItems: "center", opacity: isCreating ? 0.6 : 1 }}
            >
              {isCreating
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={{ color: "#fff", fontWeight: "900", fontStyle: "italic", textTransform: "uppercase", fontSize: 14, letterSpacing: -0.5 }}>CRÉER ET CONFIGURER</Text>
              }
            </Pressable>
          </BottomSheetScrollView>
        ) : (
          <BottomSheetScrollView
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
          >
            <View className="flex-row items-center mb-5">
              <Pressable onPress={() => setSheetMode("picker")} hitSlop={12}>
                <Text className="text-primary text-xl mr-3">←</Text>
              </Pressable>
              <View className="flex-1">
                <Text className="text-white font-black italic uppercase tracking-tighter text-base">
                  {pendingExo?.nom ?? draft[editIndex ?? 0]?.nom ?? "EXERCICE"}
                </Text>
                <Text className="text-gray-500 text-xs">
                  {editIndex !== null ? "Modifier les paramètres" : "Configurer"}
                </Text>
              </View>
            </View>

            <ExerciceForm values={configValues} onChange={handleConfigChange} />

            <Pressable
              onPress={handleConfirmConfig}
              className="bg-primary rounded-xl py-4 items-center mt-5"
              style={{ minHeight: 52, justifyContent: "center" }}
            >
              <Text
                className="text-white font-black uppercase text-sm text-center px-2"
                style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
              >
                {editIndex !== null ? "Modifier" : "Ajouter à la séance"}
              </Text>
            </Pressable>
          </BottomSheetScrollView>
        )}
      </BottomSheet>
    </SafeAreaView>
  );
}
