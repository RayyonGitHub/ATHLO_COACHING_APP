import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { router, useFocusEffect } from "expo-router";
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
  View,
} from "react-native";
import { CalendarList } from "react-native-calendars";
import { SafeAreaView } from "react-native-safe-area-context";

import { Toast } from "@/components/Toast";
import { useAuth } from "@/context/AuthContext";
import { fetchAthleteCalendarSeances, reserverSeance, annulerReservation } from "@/lib/sessions-api";
import type { AthleteProfile, SeanceDetail } from "@/lib/types";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const TODAY = new Date().toISOString().split("T")[0];

const CALENDAR_THEME = {
  backgroundColor: "#121212",
  calendarBackground: "#121212",
  textSectionTitleColor: "#6B7280",
  selectedDayBackgroundColor: "#FF6B00",
  selectedDayTextColor: "#ffffff",
  todayTextColor: "#FF6B00",
  todayBackgroundColor: "transparent",
  dayTextColor: "#E5E7EB",
  textDisabledColor: "#374151",
  dotColor: "#FF6B00",
  selectedDotColor: "#ffffff",
  arrowColor: "#FF6B00",
  disabledArrowColor: "#374151",
  monthTextColor: "#ffffff",
  indicatorColor: "#FF6B00",
  textMonthFontWeight: "700" as const,
  textDayFontSize: 14,
  textMonthFontSize: 15,
  textDayHeaderFontSize: 11,
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDayFR(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function getStatusColor(seance: SeanceDetail): string {
  if (seance.statut === "terminee" || seance.statut === "done") return "#22C55E";
  if (seance.statut === "ratee" || seance.statut === "missed") return "#EF4444";
  if (seance.jour_prevu < TODAY) return "#6B7280";
  return "#FF6B00";
}

function getStatusLabel(seance: SeanceDetail): string {
  if (seance.statut === "terminee" || seance.statut === "done") return "Terminée";
  if (seance.statut === "ratee" || seance.statut === "missed") return "Ratée";
  if (seance.jour_prevu < TODAY) return "Passée";
  if (seance.jour_prevu === TODAY) return "Aujourd'hui";
  return "À venir";
}

// ---------------------------------------------------------------------------
// Seance row in day list
// ---------------------------------------------------------------------------

function SeanceRow({
  seance,
  onPress,
}: {
  seance: SeanceDetail;
  onPress: () => void;
}) {
  const color = getStatusColor(seance);
  const label = getStatusLabel(seance);
  const time = seance.heure_debut
    ? `${seance.heure_debut}${seance.heure_fin ? ` – ${seance.heure_fin}` : ""}`
    : null;

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center bg-card border border-border rounded-2xl px-4 py-3 mb-2"
    >
      <View className="flex-1">
        <Text className="text-white font-semibold text-sm">{seance.titre}</Text>
        {time && <Text className="text-gray-500 text-xs mt-0.5">{time}</Text>}
        {seance.programme_titre && (
          <Text className="text-gray-600 text-xs mt-0.5">{seance.programme_titre}</Text>
        )}
      </View>
      <View
        className="rounded-lg px-2 py-0.5 ml-2"
        style={{ backgroundColor: color + "20" }}
      >
        <Text style={{ color, fontSize: 10, fontWeight: "700" }}>{label}</Text>
      </View>
      <Text className="text-gray-500 text-base ml-2">›</Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Exercise row in sheet
// ---------------------------------------------------------------------------

function ExerciceSheetRow({ ex }: { ex: NonNullable<SeanceDetail["exercices_details"]>[number] }) {
  const names = [ex.exercice_nom, (ex as any).nom, (ex as any).nom_exercice, (ex as any).exercice_nom_complet, (ex as any).exercice_detail?.nom, (ex as any).exercice?.nom];
  const nom = names.find((name) => typeof name === "string" && name.trim() && !/^exercice\s*\d*$/i.test(name.trim())) ?? `Exercice ${ex.ordre ?? ""}`.trim();
  return (
    <View className="flex-row items-center bg-[#2D2D2D] rounded-xl px-4 py-3 mb-2">
      <View className="w-7 h-7 rounded-lg bg-primary/20 items-center justify-center mr-3">
        <Text className="text-primary text-xs font-black">{ex.ordre}</Text>
      </View>
      <View className="flex-1">
        <Text className="text-white font-semibold text-sm">{nom}</Text>
        <Text className="text-gray-500 text-xs mt-0.5">
          {ex.series} × {ex.repetitions} reps
          {ex.repos_secondes ? ` • ${ex.repos_secondes}s` : ""}
        </Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

interface ToastState {
  isOpen: boolean;
  message: string;
  type: "success" | "error";
}

export default function AthleteCalendar() {
  const { profile } = useAuth();
  const athlete = profile as AthleteProfile | null;
  const creditsLeft = athlete?.seances_restantes ?? null;
  const hasCredits = typeof creditsLeft === "number" ? creditsLeft > 0 : true;

  const [seances, setSeances] = useState<SeanceDetail[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(TODAY);
  const [selectedSeance, setSelectedSeance] = useState<SeanceDetail | null>(null);
  const [isActing, setIsActing] = useState(false);
  const [toast, setToast] = useState<ToastState>({ isOpen: false, message: "", type: "success" });

  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["55%", "85%"], []);

  const showToast = useCallback((message: string, type: "success" | "error") => {
    setToast({ isOpen: true, message, type });
  }, []);

  const hideToast = useCallback(() => {
    setToast((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchAthleteCalendarSeances();
      setSeances(data);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur de chargement");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  // ---------------------------------------------------------------------------
  // Computed
  // ---------------------------------------------------------------------------

  const markedDates = useMemo(() => {
    const marks: Record<
      string,
      { dots: { key: string; color: string }[]; selected?: boolean; selectedColor?: string }
    > = {};

    seances.forEach((s) => {
      if (!s.jour_prevu) return;
      const day = s.jour_prevu;
      if (!marks[day]) marks[day] = { dots: [] };
      marks[day].dots.push({ key: `seance_${s.id}`, color: getStatusColor(s) });
    });

    if (!marks[selectedDate]) marks[selectedDate] = { dots: [] };
    marks[selectedDate].selected = true;
    marks[selectedDate].selectedColor = "#FF6B00";

    return marks;
  }, [seances, selectedDate]);

  const selectedDaySeances = useMemo(
    () => seances.filter((s) => s.jour_prevu === selectedDate),
    [seances, selectedDate]
  );

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  const openDetail = useCallback((seance: SeanceDetail) => {
    setSelectedSeance(seance);
    sheetRef.current?.expand();
  }, []);

  const handleReserver = useCallback(async () => {
    if (!selectedSeance) return;
    if (!hasCredits) {
      showToast("Crédits épuisés. Renouvelez pour réserver.", "error");
      return;
    }
    setIsActing(true);
    try {
      await reserverSeance(selectedSeance.id);
      showToast("Séance réservée !", "success");
      sheetRef.current?.close();
      await load();
    } catch (err) {
      showToast(
        (err as { message?: string })?.message ?? "Impossible de réserver.",
        "error"
      );
    } finally {
      setIsActing(false);
    }
  }, [selectedSeance, load, showToast, hasCredits]);

  const handleAnnuler = useCallback(async () => {
    if (!selectedSeance?.inscription_id) return;
    setIsActing(true);
    try {
      await annulerReservation(selectedSeance.inscription_id);
      showToast("Réservation annulée.", "success");
      sheetRef.current?.close();
      await load();
    } catch (err) {
      showToast(
        (err as { message?: string })?.message ?? "Impossible d'annuler.",
        "error"
      );
    } finally {
      setIsActing(false);
    }
  }, [selectedSeance, load, showToast]);

  const renderBackdrop = useCallback(
    (props: Parameters<typeof BottomSheetBackdrop>[0]) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.6} />
    ),
    []
  );

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  const isDone =
    selectedSeance?.statut === "terminee" || selectedSeance?.statut === "done";
  const isRatee =
    selectedSeance?.statut === "ratee" || selectedSeance?.statut === "missed";
  const canReserver =
    selectedSeance &&
    !isDone &&
    !isRatee &&
    selectedSeance.type === "collective" &&
    !selectedSeance.inscription_id &&
    hasCredits;
  const canAnnuler =
    selectedSeance &&
    !isDone &&
    !isRatee &&
    !!selectedSeance.inscription_id;

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="px-6 pt-6 pb-2 flex-row items-center justify-between">
        <Text className="text-white font-black italic uppercase tracking-tighter text-3xl">
          CALENDRIER
        </Text>
        {isLoading && <ActivityIndicator color="#FF6B00" size="small" />}
      </View>

      {/* Legend */}
      <View className="flex-row px-6 pb-3 gap-4">
        {[
          { color: "#22C55E", label: "Terminée" },
          { color: "#FF6B00", label: "À venir" },
          { color: "#EF4444", label: "Ratée" },
          { color: "#6B7280", label: "Passée" },
        ].map((item) => (
          <View key={item.label} className="flex-row items-center gap-1.5">
            <View className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
            <Text className="text-gray-500 text-xs">{item.label}</Text>
          </View>
        ))}
      </View>

      {/* CalendarList */}
      <CalendarList
        current={selectedDate}
        pastScrollRange={6}
        futureScrollRange={12}
        calendarHeight={340}
        markingType="multi-dot"
        markedDates={markedDates}
        onDayPress={(day) => setSelectedDate(day.dateString)}
        theme={CALENDAR_THEME}
        showScrollIndicator={false}
        style={{ maxHeight: 340 }}
      />

      {/* Day seances */}
      <View className="flex-1 px-6 pt-4">
        <Text className="text-white font-bold text-sm mb-3 capitalize">
          {formatDayFR(selectedDate)}
        </Text>

        {error ? (
          <View className="items-center py-4">
            <Text className="text-gray-500 text-sm mb-2">{error}</Text>
            <Pressable onPress={load} className="bg-primary rounded-xl px-4 py-2">
              <Text className="text-white text-xs font-black uppercase">Réessayer</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={selectedDaySeances}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => (
              <SeanceRow seance={item} onPress={() => openDetail(item)} />
            )}
            showsVerticalScrollIndicator={false}
            refreshing={isLoading}
            onRefresh={load}
            ListEmptyComponent={
              <View className="items-center py-8">
                <Text className="text-3xl mb-2">📅</Text>
                <Text className="text-gray-500 text-sm">Aucune séance ce jour</Text>
              </View>
            }
          />
        )}
      </View>

      {/* Detail BottomSheet */}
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
          {selectedSeance && (
            <>
              <Text className="text-white font-black italic uppercase tracking-tighter text-lg mb-1">
                {selectedSeance.titre}
              </Text>

              {/* Meta row */}
              <View className="flex-row flex-wrap gap-2 mb-4">
                <View
                  className="rounded-lg px-2 py-0.5"
                  style={{ backgroundColor: getStatusColor(selectedSeance) + "20" }}
                >
                  <Text style={{ color: getStatusColor(selectedSeance), fontSize: 11, fontWeight: "700" }}>
                    {getStatusLabel(selectedSeance)}
                  </Text>
                </View>
                {selectedSeance.type && (
                  <View className="bg-[#2D2D2D] rounded-lg px-2 py-0.5">
                    <Text className="text-gray-400 text-xs font-semibold capitalize">
                      {selectedSeance.type}
                    </Text>
                  </View>
                )}
              </View>

              {/* Date / time */}
              {selectedSeance.jour_prevu && (
                <Text className="text-gray-400 text-sm mb-1 capitalize">
                  {formatDayFR(selectedSeance.jour_prevu)}
                  {selectedSeance.heure_debut
                    ? `  •  ${selectedSeance.heure_debut}${selectedSeance.heure_fin ? `–${selectedSeance.heure_fin}` : ""}`
                    : ""}
                </Text>
              )}
              {selectedSeance.coach_nom && (
                <Text className="text-gray-500 text-xs mb-4">
                  Coach : {selectedSeance.coach_nom}
                </Text>
              )}
              {selectedSeance.description ? (
                <Text className="text-gray-400 text-sm mb-4">{selectedSeance.description}</Text>
              ) : null}

              {/* Exercices list */}
              {selectedSeance.exercices_details?.length ? (
                <>
                  <Text className="text-white font-black italic uppercase tracking-tighter text-xs mb-3">
                    EXERCICES ({selectedSeance.exercices_details.length})
                  </Text>
                  {selectedSeance.exercices_details.map((ex) => (
                    <ExerciceSheetRow key={ex.id} ex={ex} />
                  ))}
                </>
              ) : null}

              {/* Action buttons */}
              {canReserver && (
                <Pressable
                  onPress={handleReserver}
                  disabled={isActing}
                  className={`bg-primary rounded-xl py-4 items-center mt-4 ${isActing ? "opacity-60" : ""}`}
                  style={{ minHeight: 52, justifyContent: "center" }}
                >
                  {isActing ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text
                      className="text-white font-black uppercase text-sm text-center px-2"
                      style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
                    >
                      Réserver
                    </Text>
                  )}
                </Pressable>
              )}

              {!hasCredits && selectedSeance && !isDone && !isRatee && (
                <View className="bg-orange-900/20 border border-orange-700/50 rounded-xl px-4 py-3 mt-4">
                  <Text className="text-orange-300 text-xs font-bold uppercase">Crédits épuisés</Text>
                  <Text className="text-orange-200/80 text-xs mt-1">
                    Renouvelez pour réserver une séance.
                  </Text>
                  <Pressable
                    onPress={() => router.push("/(tabs)/athlete/topup")}
                    className="bg-primary rounded-xl py-3 items-center mt-3"
                  >
                    <Text className="text-white font-black uppercase text-xs">Renouveler</Text>
                  </Pressable>
                </View>
              )}

              {canAnnuler && (
                <Pressable
                  onPress={handleAnnuler}
                  disabled={isActing}
                  className={`bg-red-900/30 border border-red-800 rounded-xl py-4 items-center mt-4 ${isActing ? "opacity-60" : ""}`}
                  style={{ minHeight: 52, justifyContent: "center" }}
                >
                  {isActing ? (
                    <ActivityIndicator color="#EF4444" />
                  ) : (
                    <Text
                      className="text-red-400 font-black uppercase text-sm text-center px-2"
                      style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
                    >
                      Annuler ma réservation
                    </Text>
                  )}
                </Pressable>
              )}
            </>
          )}
        </BottomSheetScrollView>
      </BottomSheet>

      {/* Toast */}
      <Toast
        isOpen={toast.isOpen}
        onClose={hideToast}
        message={toast.message}
        type={toast.type}
      />
    </SafeAreaView>
  );
}
