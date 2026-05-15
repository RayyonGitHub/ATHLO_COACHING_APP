import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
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
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { createSeance, fetchProgrammeDetail, planifierSeance } from "@/lib/programs-api";
import type { ProgrammeDetail, SeanceDetail } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDateFR(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function toDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function toTimeString(d: Date): string {
  const h = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${min}`;
}

type PickerField = "date" | "debut" | "fin";

// ---------------------------------------------------------------------------
// Seance row
// ---------------------------------------------------------------------------

function SeanceRow({
  seance,
  onPlanifier,
  onManageExercices,
}: {
  seance: SeanceDetail;
  onPlanifier: () => void;
  onManageExercices: () => void;
}) {
  const isPlanned = !!seance.jour_prevu && seance.jour_prevu !== "1970-01-01";
  const isDone = seance.statut === "terminee" || seance.statut === "done";
  const isMissed = seance.statut === "ratee" || seance.statut === "missed";

  const statusColor = isDone
    ? "#22C55E"
    : isMissed
    ? "#EF4444"
    : isPlanned
    ? "#FF6B00"
    : "#6B7280";

  const statusLabel = isDone
    ? "Terminée"
    : isMissed
    ? "Ratée"
    : isPlanned
    ? "Planifiée"
    : "Non planifiée";

  const exoCount = seance.exercices?.length ?? 0;

  return (
    <View className="bg-card border border-border rounded-2xl px-4 py-3 mb-2">
      <View className="flex-row items-center">
        <View
          className="w-2.5 h-2.5 rounded-full mr-3"
          style={{ backgroundColor: statusColor }}
        />
        <View className="flex-1">
          <Text className="text-white font-semibold text-sm">{seance.titre}</Text>
          {isPlanned && seance.jour_prevu && (
            <Text className="text-gray-500 text-xs mt-0.5">
              {formatDateFR(seance.jour_prevu)}
              {seance.heure_debut
                ? `  •  ${seance.heure_debut}–${seance.heure_fin ?? "?"}`
                : ""}
            </Text>
          )}
        </View>
        <View
          className="rounded-lg px-2 py-0.5"
          style={{ backgroundColor: statusColor + "20" }}
        >
          <Text style={{ color: statusColor, fontSize: 10, fontWeight: "700" }}>
            {statusLabel}
          </Text>
        </View>
      </View>
      <View className="flex-row gap-2 mt-3">
        <Pressable
          onPress={onManageExercices}
          className="flex-1 bg-[#2D2D2D] border border-[#3D3D3D] rounded-xl px-3 py-2 flex-row items-center"
        >
          <Text className="text-gray-400 text-xs flex-1">
            {exoCount > 0 ? `${exoCount} exercice${exoCount > 1 ? "s" : ""}` : "Ajouter exercices"}
          </Text>
          <Text className="text-primary text-xs">→</Text>
        </Pressable>
        {!isDone && !isMissed && (
          <Pressable
            onPress={onPlanifier}
            className="bg-primary/20 border border-primary/40 rounded-xl px-3 py-2"
          >
            <Text className="text-primary text-xs font-bold">Planifier</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function ProgrammeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const programmeId = Number(id);

  const [programme, setProgramme] = useState<ProgrammeDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Planification state
  const [selectedSeance, setSelectedSeance] = useState<SeanceDetail | null>(null);
  const [planDate, setPlanDate] = useState(new Date());
  const [planDebut, setPlanDebut] = useState<Date>(() => {
    const d = new Date();
    d.setHours(d.getHours() + 1, 0, 0, 0);
    return d;
  });
  const [planFin, setPlanFin] = useState<Date>(() => {
    const d = new Date();
    d.setHours(d.getHours() + 2, 0, 0, 0);
    return d;
  });
  const [pickerField, setPickerField] = useState<PickerField | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Création séance state
  const [newSeanceTitre, setNewSeanceTitre] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const sheetRef = useRef<BottomSheet>(null);
  const createSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["55%", "75%"], []);
  const createSnapPoints = useMemo(() => ["40%"], []);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchProgrammeDetail(programmeId);
      setProgramme(data);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur de chargement");
    } finally {
      setIsLoading(false);
    }
  }, [programmeId]);

  useEffect(() => {
    load();
  }, [load]);

  const openPlanSheet = useCallback((seance: SeanceDetail) => {
    setSelectedSeance(seance);
    setSaveError(null);
    setPickerField(null);
    sheetRef.current?.expand();
  }, []);

  const handleDateChange = useCallback(
    (_event: DateTimePickerEvent, selected?: Date) => {
      if (Platform.OS === "android") setPickerField(null);
      if (!selected) return;
      if (pickerField === "date") setPlanDate(selected);
      else if (pickerField === "debut") setPlanDebut(selected);
      else if (pickerField === "fin") setPlanFin(selected);
    },
    [pickerField]
  );

  const handleSave = useCallback(async () => {
    if (!selectedSeance) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await planifierSeance(selectedSeance.id, {
        jour_prevu: toDateString(planDate),
        heure_debut: toTimeString(planDebut),
        heure_fin: toTimeString(planFin),
      });
      sheetRef.current?.close();
      load();
    } catch (err) {
      setSaveError(
        (err as { message?: string })?.message ?? "Erreur lors de la planification."
      );
    } finally {
      setIsSaving(false);
    }
  }, [selectedSeance, planDate, planDebut, planFin, load]);

  const openCreateSheet = useCallback(() => {
    setNewSeanceTitre("");
    setCreateError(null);
    createSheetRef.current?.expand();
  }, []);

  const handleCreateSeance = useCallback(async () => {
    if (!newSeanceTitre.trim()) {
      setCreateError("Le titre est requis.");
      return;
    }
    setIsCreating(true);
    setCreateError(null);
    try {
      await createSeance({ titre: newSeanceTitre.trim(), programme: programmeId });
      createSheetRef.current?.close();
      load();
    } catch (err) {
      setCreateError(
        (err as { message?: string })?.message ?? "Erreur lors de la création."
      );
    } finally {
      setIsCreating(false);
    }
  }, [newSeanceTitre, programmeId, load]);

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
        <Pressable onPress={() => router.back()} className="mr-4" hitSlop={12}>
          <Text className="text-primary text-xl">←</Text>
        </Pressable>
        <Text
          className="text-white font-black italic uppercase tracking-tighter text-2xl flex-1"
          numberOfLines={1}
        >
          {programme?.titre ?? "PROGRAMME"}
        </Text>
      </View>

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
          data={programme?.seances ?? []}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <SeanceRow
              seance={item}
              onPlanifier={() => openPlanSheet(item)}
              onManageExercices={() =>
                router.push(`/(tabs)/coach/seances/${item.id}` as never)
              }
            />
          )}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
          ListHeaderComponent={
            programme ? (
              <View className="mb-4">
                {programme.description ? (
                  <Text className="text-gray-400 text-sm mb-3">
                    {programme.description}
                  </Text>
                ) : null}
                {programme.athlete && (
                  <View className="flex-row items-center bg-card border border-border rounded-xl px-3 py-2 mb-4">
                    <View className="w-8 h-8 rounded-full bg-primary/20 items-center justify-center mr-2">
                      <Text className="text-primary font-black text-xs">
                        {(programme.athlete.prenom?.[0] ?? "").toUpperCase()}
                        {(programme.athlete.nom?.[0] ?? "").toUpperCase()}
                      </Text>
                    </View>
                    <Text className="text-white text-sm font-semibold">
                      {programme.athlete.prenom} {programme.athlete.nom}
                    </Text>
                  </View>
                )}
                <Text className="text-white font-black italic uppercase tracking-tighter text-base mb-3">
                  SÉANCES ({programme.seances?.length ?? 0})
                </Text>
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View className="items-center py-12">
              <Text className="text-4xl mb-3">📅</Text>
              <Text className="text-gray-400 text-sm">
                Aucune séance dans ce programme
              </Text>
            </View>
          }
        />
      )}

      {/* FAB: créer une séance */}
      {!isLoading && !error && (
        <Pressable
          onPress={openCreateSheet}
          style={{ position: "absolute", bottom: 24, right: 24 }}
          className="w-14 h-14 rounded-full bg-primary items-center justify-center shadow-lg"
        >
          <Text className="text-white text-3xl font-light" style={{ lineHeight: 36 }}>
            +
          </Text>
        </Pressable>
      )}

      {/* Création séance BottomSheet */}
      <BottomSheet
        ref={createSheetRef}
        index={-1}
        snapPoints={createSnapPoints}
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
          <Text className="text-white font-black italic uppercase tracking-tighter text-lg mb-5">
            NOUVELLE SÉANCE
          </Text>

          {createError && (
            <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
              <Text className="text-red-400 text-sm">{createError}</Text>
            </View>
          )}

          <View className="mb-5">
            <Text className="text-gray-400 text-xs mb-1.5">Titre *</Text>
            <TextInput
              value={newSeanceTitre}
              onChangeText={setNewSeanceTitre}
              placeholder="ex: Séance Push J1"
              placeholderTextColor="#6B7280"
              autoCapitalize="sentences"
              style={{
                backgroundColor: "#2D2D2D",
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 12,
                color: "#fff",
                fontSize: 14,
                borderWidth: 1,
                borderColor: "#3D3D3D",
              }}
            />
          </View>

          <Pressable
            onPress={handleCreateSeance}
            disabled={isCreating}
            className={`bg-primary rounded-xl py-4 items-center ${isCreating ? "opacity-60" : ""}`}
          >
            {isCreating ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white font-black italic uppercase tracking-tighter text-sm">
                CRÉER LA SÉANCE
              </Text>
            )}
          </Pressable>
        </BottomSheetScrollView>
      </BottomSheet>

      {/* Planification BottomSheet */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#1E1E1E" }}
        handleIndicatorStyle={{ backgroundColor: "#6B7280" }}
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
        >
          <Text className="text-white font-black italic uppercase tracking-tighter text-lg mb-1">
            PLANIFIER LA SÉANCE
          </Text>
          {selectedSeance && (
            <Text className="text-gray-400 text-sm mb-5">
              {selectedSeance.titre}
            </Text>
          )}

          {saveError && (
            <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
              <Text className="text-red-400 text-sm">{saveError}</Text>
            </View>
          )}

          {/* Date */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-2">Date</Text>
            <Pressable
              onPress={() =>
                setPickerField(pickerField === "date" ? null : "date")
              }
              className={`bg-[#2D2D2D] border rounded-xl px-4 py-3 ${
                pickerField === "date" ? "border-primary" : "border-[#3D3D3D]"
              }`}
            >
              <Text className="text-white text-sm">
                {planDate.toLocaleDateString("fr-FR", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </Text>
            </Pressable>
            {pickerField === "date" && (
              <DateTimePicker
                value={planDate}
                mode="date"
                display={Platform.OS === "ios" ? "inline" : "default"}
                minimumDate={new Date()}
                onChange={handleDateChange}
                themeVariant="dark"
              />
            )}
          </View>

          {/* Heure début */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-2">Heure de début</Text>
            <Pressable
              onPress={() =>
                setPickerField(pickerField === "debut" ? null : "debut")
              }
              className={`bg-[#2D2D2D] border rounded-xl px-4 py-3 ${
                pickerField === "debut" ? "border-primary" : "border-[#3D3D3D]"
              }`}
            >
              <Text className="text-white text-sm">
                {toTimeString(planDebut)}
              </Text>
            </Pressable>
            {pickerField === "debut" && (
              <DateTimePicker
                value={planDebut}
                mode="time"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                is24Hour
                onChange={handleDateChange}
                themeVariant="dark"
              />
            )}
          </View>

          {/* Heure fin */}
          <View className="mb-6">
            <Text className="text-gray-400 text-xs mb-2">Heure de fin</Text>
            <Pressable
              onPress={() =>
                setPickerField(pickerField === "fin" ? null : "fin")
              }
              className={`bg-[#2D2D2D] border rounded-xl px-4 py-3 ${
                pickerField === "fin" ? "border-primary" : "border-[#3D3D3D]"
              }`}
            >
              <Text className="text-white text-sm">
                {toTimeString(planFin)}
              </Text>
            </Pressable>
            {pickerField === "fin" && (
              <DateTimePicker
                value={planFin}
                mode="time"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                is24Hour
                onChange={handleDateChange}
                themeVariant="dark"
              />
            )}
          </View>

          <Pressable
            onPress={handleSave}
            disabled={isSaving}
            className={`bg-primary rounded-xl py-4 items-center ${isSaving ? "opacity-60" : ""}`}
          >
            {isSaving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-white font-black italic uppercase tracking-tighter text-sm">
                CONFIRMER LA PLANIFICATION
              </Text>
            )}
          </Pressable>
        </BottomSheetScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}
